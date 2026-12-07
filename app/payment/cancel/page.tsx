"use client"

import Link from "next/link"
import { XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="rounded-2xl border-border/70 shadow-xs">
        <CardContent className="space-y-6 p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300">
            <XCircle className="size-6" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl font-bold text-foreground">
              Checkout Cancelled
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your Stripe Checkout session was cancelled. No charge was made and
              your vendor subscription remains unchanged.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link href="/dashboard/vendor/subscription" className="block">
              <Button variant="outline" className="w-full rounded-lg">
                View Subscription
              </Button>
            </Link>
            <Link href="/payment" className="block">
              <Button className="w-full rounded-lg bg-[#881c36] text-white hover:bg-[#72162c]">
                Try Again
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
