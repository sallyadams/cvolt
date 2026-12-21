"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"

function ResetPasswordForm() {
  const token = useSearchParams().get("token") || ""
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (password.length < 8) return setError("Le mot de passe doit contenir au moins 8 caractères.")
    if (password !== confirm) return setError("Les deux mots de passe ne correspondent pas.")
    setIsLoading(true)
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setDone(true)
        setTimeout(() => router.push("/login"), 2500)
      } else {
        setError(data.error || "Une erreur est survenue. Réessayez.")
      }
    } catch {
      setError("Une erreur est survenue. Réessayez.")
    } finally {
      setIsLoading(false)
    }
  }

  if (!token) {
    return (
      <p className="text-center text-sm text-gray-700">
        Ce lien est incomplet.{" "}
        <Link href="/forgot-password" className="font-medium text-indigo-600">Demandez un nouveau lien</Link>.
      </p>
    )
  }

  if (done) {
    return (
      <div className="rounded-md bg-green-50 p-4 text-sm text-green-800 text-center">
        Mot de passe modifié. Redirection vers la connexion…
      </div>
    )
  }

  const inputClass =
    "appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"

  return (
    <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
      <input type="password" autoComplete="new-password" required className={inputClass}
        placeholder="Nouveau mot de passe (8 caractères min.)" value={password} onChange={(e) => setPassword(e.target.value)} />
      <input type="password" autoComplete="new-password" required className={inputClass}
        placeholder="Confirmer le mot de passe" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {error && <div className="text-red-600 text-sm text-center">{error}</div>}
      <button type="submit" disabled={isLoading}
        className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
        {isLoading ? "Enregistrement..." : "Enregistrer le nouveau mot de passe"}
      </button>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">Nouveau mot de passe</h2>
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  )
}
