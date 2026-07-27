"use client"

import type { ReactNode } from "react"

import { AppShell, type SessionUser } from "@client/components/layout/app-shell"

export function ConditionalAppShell({
  authenticated,
  user,
  attentionCount,
  children,
}: {
  authenticated: boolean
  user?: SessionUser
  attentionCount?: number
  children: ReactNode
}) {
  if (!authenticated) {
    return <div className="premium-bg min-h-screen">{children}</div>
  }

  return (
    <AppShell user={user} attentionCount={attentionCount}>
      {children}
    </AppShell>
  )
}
