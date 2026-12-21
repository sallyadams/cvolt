import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { limitRequest, rateLimit } from "@/lib/rate-limit"
import { RESET_TOKEN_TTL_MS, appUrl, newResetToken, sendResetEmail } from "@/lib/password-reset"

// Always answers the same way, so nobody can use this to find out which emails have an account.
const GENERIC = { message: "Si un compte existe pour cet e-mail, un lien de réinitialisation vient d'être envoyé." }

export async function POST(req: NextRequest) {
  const limited = limitRequest(req, "forgot-password", 5, 15 * 60 * 1000)
  if (limited) return limited

  const body = await req.json().catch(() => null)
  const email = typeof body?.email === "string" ? body.email.toLowerCase().trim() : ""
  if (!email) return NextResponse.json({ error: "E-mail requis" }, { status: 400 })

  // At most 3 emails per address every hour.
  if (!rateLimit(`forgot-password-email:${email}`, 3, 60 * 60 * 1000)) {
    return NextResponse.json(GENERIC)
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } })
    if (user) {
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } })
      const { token, tokenHash } = newResetToken()
      await prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
      })
      await sendResetEmail(email, `${appUrl()}/reset-password?token=${token}`)
    }
  } catch (err) {
    console.error("[forgot-password] error:", err)
  }

  return NextResponse.json(GENERIC)
}
