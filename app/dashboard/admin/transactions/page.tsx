"use client"

import * as React from "react"
import Link from "next/link"
import { CreditCard, Loader2, ShieldAlert } from "lucide-react"
import { useSession } from "@/lib/auth-client"
import {
  getAdminTransactions,
  type AdminTransactionRecord,
} from "@/lib/actions/admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

function formatDate(value?: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function getStatusBadge(status: string) {
  const s = status.toLowerCase()
  if (s === "completed") {
    return {
      label: "Completed",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    }
  }
  if (s === "pending") {
    return {
      label: "Pending",
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
    }
  }
  if (s === "expired") {
    return {
      label: "Expired",
      className: "bg-muted text-muted-foreground border-border",
    }
  }
  return {
    label: s === "failed" ? "Failed" : "Cancelled",
    className:
      "bg-red-600 text-white border-red-600 dark:bg-red-900 dark:text-red-100",
  }
}

export default function AdminTransactionsPage() {
  const { data: session, isPending: sessionLoading } = useSession()
  const role = session?.user?.role

  const [transactions, setTransactions] = React.useState<
    AdminTransactionRecord[]
  >([])
  const [loading, setLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (sessionLoading || role !== "admin") return
    let active = true
    getAdminTransactions()
      .then((data) => {
        if (!active) return
        setTransactions(data)
        setErrorMsg(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load platform transactions."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, sessionLoading])

  if (
    sessionLoading ||
    (role === "admin" && loading && transactions.length === 0 && !errorMsg)
  ) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading platform transactions...
        </div>
      </div>
    )
  }

  if (!session?.user || role !== "admin") {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <ShieldAlert className="size-10 text-rose-600" />
            <h1 className="mt-3 font-serif text-xl font-bold">
              Admin Access Only
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Only administrators can audit platform subscription transactions.
            </p>
            <Link href="/" className="mt-5">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
          Platform Transactions
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Read-only audit log of Stripe Checkout subscription payments. Payment
          statuses are strictly managed by verified Stripe webhooks.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMsg}
        </div>
      )}

      <Card className="overflow-hidden rounded-2xl border-border/70 py-0 shadow-xs">
        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <div className="flex flex-col items-center py-14 text-center">
              <CreditCard className="size-8 text-muted-foreground/60" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No transactions recorded yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Vendor Stripe subscription payments will appear here once
                initiated.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/25 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">Vendor</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Transaction Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {transactions.map((tx) => {
                    const badge = getStatusBadge(tx.status)
                    return (
                      <tr key={tx._id} className="text-xs">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-foreground">
                            {tx.vendorName}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {tx.vendorEmail}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-foreground">
                          {tx.plan}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-foreground">
                          ${tx.amount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          {formatDate(tx.paidAt || tx.createdAt)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
