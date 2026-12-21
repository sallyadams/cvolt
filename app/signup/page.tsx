"use client"

import { useState, useEffect } from "react"
import { signIn } from "next-auth/react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

export default function SignupPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [plan, setPlan] = useState<string | null>(null)
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null)
  const router = useRouter()
  const french = usePathname()?.split("/")[1] === "fr"

  // Read ?plan= from URL client-side only (avoids useSearchParams SSR suspension
  // that causes a blank page before JS loads in production).
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const p = params.get("plan")
      if (p) setPlan(p === "gratuit" ? "free" : p)
      const cb = params.get("callbackUrl")
      // only same-site paths, never "//evil.com" or full URLs
      if (cb && cb.startsWith("/") && !cb.startsWith("//")) setCallbackUrl(cb)
    } catch (e) {
      console.error("[signup] failed to read plan param:", e)
    }
  }, [])

  const destination =
    callbackUrl ?? (plan && plan !== "free" ? `/upgrade?plan=${plan}` : "/dashboard")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, fullName }),
      })

      const data = await response.json().catch(() => ({}))

      if (response.ok) {
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        })

        if (result?.error) {
          console.error("[signup] auto-login failed:", result.error)
          setError(french ? "Compte créé. Connectez-vous pour continuer." : "Account created but sign-in failed — please log in manually.")
        } else {
          router.push(destination)
        }
      } else {
        const frenchErrors: Record<string, string> = {
          "Email is required": "Indiquez votre adresse e-mail.",
          "Password is required": "Saisissez un mot de passe.",
          "Password must be at least 6 characters": "Le mot de passe doit comporter au moins 6 caractères.",
          "An account with this email already exists": "Un compte existe déjà avec cette adresse e-mail.",
        }
        setError(french
          ? frenchErrors[data.error] ?? "Impossible de créer le compte. Veuillez réessayer."
          : data.error || "Something went wrong. Please try again.")
      }
    } catch (err) {
      console.error("[signup] unexpected error:", err)
      setError(french ? "Vérifiez votre connexion, puis réessayez." : "Network error. Please check your connection and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSignIn = () => {
    signIn("google", { callbackUrl: destination })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {french ? "Créez votre compte CVolt" : "Create your CVolt account"}
          </h2>
          {plan && plan !== "free" && (
            <p className="mt-2 text-center text-sm text-indigo-600 font-medium">
              {french ? "Vous avez choisi l’offre " : "You’re signing up for the "}
              {plan.charAt(0).toUpperCase() + plan.slice(1)}{french ? "" : " plan"}
            </p>
          )}
          <p className="mt-2 text-center text-sm text-gray-600">
            {french ? "Vous avez déjà un compte ?" : "Already have an account?"}{" "}
            <Link
              href={french ? "/fr/login" : "/login"}
              className="font-medium text-indigo-600 hover:text-indigo-500"
            >
              {french ? "Se connecter" : "Sign in"}
            </Link>
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="fullName" className="sr-only">
                {french ? "Nom complet" : "Full Name"}
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder={french ? "Nom complet (facultatif)" : "Full Name (optional)"}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="email" className="sr-only">
                {french ? "Adresse e-mail" : "Email address"}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder={french ? "Adresse e-mail" : "Email address"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                {french ? "Mot de passe" : "Password"}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder={french ? "Mot de passe (6 caractères minimum)" : "Password (min. 6 characters)"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {isLoading
                ? (french ? "Création du compte…" : "Creating account…")
                : (french ? "Créer mon compte" : "Create account")}
            </button>
          </div>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gray-50 text-gray-500">
                  {french ? "Ou continuer avec" : "Or continue with"}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {french ? "S’inscrire avec Google" : "Sign up with Google"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
