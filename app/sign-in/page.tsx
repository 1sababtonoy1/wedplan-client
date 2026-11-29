"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, Lock, Mail, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { signIn } from "@/lib/auth-client"

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)

    try {
      const res = await signIn.email({
        email,
        password,
      })

      if (res.error) {
        setErrorMsg(res.error.message || "Invalid credentials. Please try again.")
      } else {
        router.push("/")
        router.refresh()
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred during sign in."
      setErrorMsg(msg)
    } finally {
      setLoading(false)
    }
  }

  // Quick demo sign-in helper
  const handleQuickDemo = async () => {
    setEmail("sarah.connor@wedplan.com")
    setPassword("Wedding2026!")
    setLoading(true)
    setErrorMsg(null)

    try {
      const res = await signIn.email({
        email: "sarah.connor@wedplan.com",
        password: "Wedding2026!",
      })
      if (res.error) {
        setErrorMsg("Demo user not found. Please register or sign up first.")
      } else {
        router.push("/")
        router.refresh()
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Demo sign in failed."
      setErrorMsg(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-border/60 bg-card p-8 shadow-lg">
        <div className="text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-500/20 via-pink-500/10 to-amber-500/20 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/60">
            <Heart className="size-6 fill-rose-500 text-rose-500" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome back to WedPlan
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to manage your wedding vendors and timeline
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-foreground">
                Password
              </label>
              <a
                href="#"
                className="text-xs text-rose-600 hover:underline dark:text-rose-400"
              >
                Forgot password?
              </a>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-border/80 bg-background py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/50"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium shadow-xs"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                Signing in...
              </span>
            ) : (
              "Sign In"
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleQuickDemo}
            disabled={loading}
            className="w-full rounded-xl text-xs font-normal"
          >
            Fill Demo Couple Credentials
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-rose-600 hover:underline dark:text-rose-400"
          >
            Sign up now
          </Link>
        </p>
      </div>
    </div>
  )
}
