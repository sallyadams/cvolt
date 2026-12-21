import { createHash, randomBytes } from "crypto"
import { CONTACT_EMAIL } from "./contact"

export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // 1 hour

export function newResetToken() {
  const token = randomBytes(32).toString("hex")
  return { token, tokenHash: hashResetToken(token) }
}

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export function appUrl() {
  return (process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://cvolt.app").replace(/\/$/, "")
}

// Sends the reset email through Resend's HTTP API. Needs RESEND_API_KEY;
// EMAIL_FROM must be an address on a domain verified in Resend.
export async function sendResetEmail(to: string, link: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error("[password-reset] RESEND_API_KEY is not set; email not sent")
    return false
  }
  const from = process.env.EMAIL_FROM || "cvolt <onboarding@resend.dev>"
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to,
      reply_to: CONTACT_EMAIL,
      subject: "Réinitialisez votre mot de passe cvolt",
      html: `<p>Bonjour,</p>
<p>Vous avez demandé à réinitialiser votre mot de passe cvolt. Cliquez sur le lien ci-dessous pour en choisir un nouveau :</p>
<p><a href="${link}">Choisir un nouveau mot de passe</a></p>
<p>Ce lien est valable 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe ne changera pas.</p>
<p>L'équipe cvolt</p>`,
      text: `Choisissez un nouveau mot de passe cvolt (lien valable 1 heure) : ${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
    }),
  })
  if (!res.ok) {
    console.error("[password-reset] Resend error", res.status, await res.text().catch(() => ""))
    return false
  }
  return true
}
