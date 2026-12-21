import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export interface TierLimits {
  ats_scans: number
  recruiter_scans: number
  bullets: number
  cover_letters: number
  linkedin_summaries: number
  tailored_cvs: number
  interview_scores: number
  job_matcher: number
  career_coach_messages: number
  case_for_hire: number
}

export const TIER_LIMITS: Record<string, TierLimits> = {
  free: {
    ats_scans: 1,
    recruiter_scans: 0,
    bullets: 0,
    cover_letters: 0,
    linkedin_summaries: 0,
    tailored_cvs: 0,
    interview_scores: 0,
    job_matcher: 0,
    career_coach_messages: 0,
    case_for_hire: 0,
  },
  starter: {
    ats_scans: 5,
    recruiter_scans: 3,
    bullets: 20,
    cover_letters: 2,
    linkedin_summaries: 1,
    tailored_cvs: 0,
    interview_scores: 3,
    job_matcher: 3,
    career_coach_messages: 10,
    case_for_hire: 2,
  },
  pro: {
    ats_scans: 20,
    recruiter_scans: 15,
    bullets: 100,
    cover_letters: 10,
    linkedin_summaries: 5,
    tailored_cvs: 5,
    interview_scores: 10,
    job_matcher: 10,
    career_coach_messages: 50,
    case_for_hire: 10,
  },
  premium: {
    ats_scans: Infinity,
    recruiter_scans: Infinity,
    bullets: Infinity,
    cover_letters: Infinity,
    linkedin_summaries: Infinity,
    tailored_cvs: Infinity,
    interview_scores: Infinity,
    job_matcher: Infinity,
    career_coach_messages: Infinity,
    case_for_hire: Infinity,
  },
}

type FreeAiUse = "upload" | "scan"

export async function hasFreeAiUse(userId: string, use: FreeAiUse) {
  const reserved = await prisma.analyticsEvent.findUnique({
    where: { id: `free-ai-launch:${use}:${userId}` },
    select: { id: true },
  })
  if (reserved) return true
  if (use === "scan") {
    return Boolean(await prisma.aTSScan.findFirst({ where: { userId }, select: { id: true } }))
  }
  return Boolean(await prisma.analyticsEvent.findFirst({
    where: { userId, eventName: "cv_uploaded" }, select: { id: true },
  }))
}

// Claim before the paid provider call. The event's primary key prevents parallel
// requests from both using the free allowance, even on different instances.
export async function reserveFreeAiUse(userId: string, use: FreeAiUse) {
  if (await hasFreeAiUse(userId, use)) return false
  const result = await prisma.analyticsEvent.createMany({
    data: { id: `free-ai-launch:${use}:${userId}`, userId, eventName: `free_ai_${use}_reserved`, properties: "{}" },
    skipDuplicates: true,
  })
  return result.count === 1
}

export async function checkFeatureAccess(
  userId: string,
  feature: keyof TierLimits
): Promise<{ allowed: boolean; tier?: string; used?: number; limit?: number }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      subscriptionTier: true,
    },
  })

  if (!user) {
    return { allowed: false }
  }

  const tier = user.subscriptionTier
  const limits = TIER_LIMITS[tier] || TIER_LIMITS.free
  const limit = limits[feature]

  if (tier === "free" || !(tier in TIER_LIMITS)) {
    if (feature !== "ats_scans") return { allowed: false, tier, used: 0, limit: 0 }
    const used = Number(await hasFreeAiUse(userId, "scan"))
    return { allowed: used === 0, tier, used, limit: 1 }
  }

  // Paid tiers get full access to their enabled features
  return {
    allowed: true,
    tier,
    limit,
  }
}

export async function incrementAICredits(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { aiCreditsUsed: { increment: 1 } },
  })
}

export async function requireAuth(
  req?: NextRequest
): Promise<{ userId: string } | NextResponse> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return { userId: session.user.id }
}

export async function requireEmployerAuth(): Promise<
  { userId: string; companyId: string } | NextResponse
> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (session.user.role !== "employer") {
    return NextResponse.json(
      { error: "This action requires an employer account" },
      { status: 403 }
    )
  }

  const company = await prisma.company.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true },
  })

  if (!company) {
    return NextResponse.json(
      { error: "No company profile found for this employer account" },
      { status: 404 }
    )
  }

  return { userId: session.user.id, companyId: company.id }
}

export async function requireAuthAndFeature(
  feature: keyof TierLimits
): Promise<{ userId: string } | NextResponse> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const access = await checkFeatureAccess(session.user.id, feature)
  if (!access.allowed) {
    return NextResponse.json(
      {
        error: "Feature limit reached",
        upgrade_required: true,
        tier_needed: access.tier === "free" ? "starter" : "pro",
        feature,
      },
      { status: 402 }
    )
  }

  return { userId: session.user.id }
}
