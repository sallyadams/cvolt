import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hasFreeAiUse } from "@/lib/middleware"

const waitlistEvent = "pro_launch_email_opt_in"
const waitlistId = (userId: string) => `cvolt-launch-opt-in:${userId}`

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        subscriptionTier: true,
        aiCreditsUsed: true,
        aiCreditsLimit: true,
        atsScans: {
          select: { overallScore: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: { atsScans: true },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const free = user.subscriptionTier === "free"
    const userId = session.user.id
    const [freeScanUsed, waitlisted] = free ? await Promise.all([
      hasFreeAiUse(userId, "scan"),
      prisma.analyticsEvent.findUnique({ where: { id: waitlistId(userId) }, select: { id: true } }).then(Boolean),
    ]) : [false, false]

    return NextResponse.json({
      launchNotification: waitlisted,
      subscriptionTier: user.subscriptionTier,
      aiCreditsUsed: free ? Number(freeScanUsed) : user.aiCreditsUsed,
      aiCreditsLimit: free ? 1 : user.aiCreditsLimit,
      totalScans: user._count.atsScans,
      lastScore: user.atsScans[0]?.overallScore ?? null,
    })
  } catch (error) {
    console.error("Dashboard stats error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Expected JSON" }, { status: 415 })
  }
  const input = await req.json().catch(() => null)
  if (typeof input?.launchNotification !== "boolean") {
    return NextResponse.json({ error: "Invalid notification preference" }, { status: 400 })
  }
  const userId = session.user.id
  const id = waitlistId(userId)
  try {
    if (input.launchNotification) {
      const account = await prisma.user.findUnique({ where: { id: userId }, select: { subscriptionTier: true } })
      if (account?.subscriptionTier !== "free") return NextResponse.json({ error: "Available to free accounts" }, { status: 403 })
      await prisma.analyticsEvent.createMany({
        data: { id, userId, eventName: waitlistEvent, properties: "{}" },
        skipDuplicates: true,
      })
    } else {
      await prisma.analyticsEvent.deleteMany({ where: { id, userId, eventName: waitlistEvent } })
    }
    return NextResponse.json({ launchNotification: input.launchNotification })
  } catch (error) {
    console.error("Could not save Pro launch preference:", error)
    return NextResponse.json({ error: "Could not save notification preference" }, { status: 500 })
  }
}
