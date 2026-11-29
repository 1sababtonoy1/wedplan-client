"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

const emptySubscribe = () => () => {}

export function ThemeToggle({ className }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme()
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false)

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        className={`text-muted-foreground hover:text-foreground ${className ?? ""}`}
        aria-label="Toggle theme"
      >
        <Sun className="size-4" />
      </Button>
    )
  }

  const isDark = resolvedTheme === "dark"

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={`text-muted-foreground hover:text-foreground ${className ?? ""}`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun className="size-4 transition-transform duration-200 rotate-0 hover:rotate-90 text-amber-400" />
      ) : (
        <Moon className="size-4 transition-transform duration-200 rotate-0 hover:-rotate-12 text-slate-700" />
      )}
    </Button>
  )
}
