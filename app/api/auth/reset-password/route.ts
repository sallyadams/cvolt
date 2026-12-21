import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { limitRequest } from "@/lib/rate-limit"
import { hashResetToken } from "@/lib/password-reset"

export async function POST(req: NextRequest) {
  const limited = limitRequest(req, "reset-password", 10, 15 * 60 * 1000)
  if (limited) return limited

  const body = await req.json().catch(() => null)
  const token = typeof body?.token === "string" ? body.token : ""
  const password = typeof body?.password === "string" ? body.password : ""

  if (!token) return NextResponse.json({ error: "Lien invalide." }, { status: 400 })
  if (password.length < 8) {
    return NextResponse.json({ error: "Le mot de passe doit contenir au moins 8 caractères." }, { status: 400 })
  }

  try {
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashResetToken(token) } })
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau." },
        { status: 400 }
      )
    }

    const passwordHash = await bcrypt.hash(password, 12)
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.passwordResetToken.deleteMany({ where: { userId: record.userId, usedAt: null } }),
    ])

    return NextResponse.json({ message: "Mot de passe modifié." })
  } catch (err) {
    console.error("[reset-password] error:", err)
    return NextResponse.json({ error: "Une erreur est survenue. Réessayez." }, { status: 500 })
  }
}
