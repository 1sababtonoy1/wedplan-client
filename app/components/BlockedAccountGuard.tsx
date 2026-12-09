"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Ban, LogOut } from "lucide-react"
import { signOut, useSession } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export function BlockedAccountGuard({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { data: session } = useSession()
  const user = session?.user as
    | (typeof session extends { user: infer U } ? U : Record<string, unknown>) & {
        blocked?: boolean
        banned?: boolean
      }
    | undefined

  const isBlocked = Boolean(user?.blocked || user?.banned)

  if (isBlocked) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <Card className="border-red-200 dark:border-red-900">
          <CardContent className="flex flex-col items-center py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300">
              <Ban className="size-6" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-bold text-foreground">
              Account Blocked
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your account has been blocked by an administrator and cannot access
              protected WedPlan features.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await signOut()
                router.push("/")
                router.refresh()
              }}
              className="mt-6 gap-2"
            >
              <LogOut className="size-4" />
              <span>Sign Out</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
