"use client"

import type { ReactNode } from "react"

import { AppShell, type SessionUser } from "@client/components/layout/app-shell"

export function ConditionalAppShell({
  authenticated,
  user,
  children,
}: {
  authenticated: boolean
  user?: SessionUser
  children: ReactNode
}) {
  if (!authenticated) {
    return <div className="premium-bg min-h-screen">{children}</div>
  }

  return <AppShell user={user}>{children}</AppShell>
}
