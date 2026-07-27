"use client"

import type { ReactNode } from "react"

import { AppShell } from "@/components/layout/app-shell"

export function ConditionalAppShell({
  authenticated,
  children,
}: {
  authenticated: boolean
  children: ReactNode
}) {
  if (!authenticated) {
    return <div className="premium-bg min-h-screen">{children}</div>
  }

  return <AppShell>{children}</AppShell>
}
