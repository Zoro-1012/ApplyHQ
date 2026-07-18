"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, CircleAlert } from "lucide-react"
import type { GmailImportResult } from "@/lib/import/import"

export function ImportManager({ gmail }: { gmail: GmailImportResult }) {
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const emails = gmail.emails
  const selectedEmails = useMemo(() => emails.filter((email) => selected[email.id] !== false), [emails, selected])
  const toggle = (id: string) => setSelected((current) => ({ ...current, [id]: current[id] === false }))
  const selectAll = () => setSelected(Object.fromEntries(emails.map((email) => [email.id, true])))
  const clearAll = () => setSelected({})

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-8">
      <div>
        <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">Import</p>
        <h1 className="text-3xl font-semibold tracking-[-0.035em]">Import applications from Gmail</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Showing real messages from your connected Google account. Parsing and saving applications come next.</p>
      </div>
      {gmail.status === "connected" && <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={selectAll}>Select all</Button><Button variant="outline" size="sm" onClick={clearAll}>Clear selection</Button><span className="self-center text-sm text-zinc-500">{selectedEmails.length} selected</span></div>}
      {gmail.status !== "connected" ? <Card className="border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8"><CardContent className="flex items-start gap-3 py-6"><CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" /><div><p className="font-medium">{gmail.status === "not-connected" ? "Connect Google to read Gmail" : "Gmail needs your permission"}</p><p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{gmail.status === "not-connected" ? "Sign in with Google to connect your account, then return here." : gmail.message}</p></div></CardContent></Card> : <Card className="border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8"><CardHeader><CardTitle>Gmail messages ({emails.length})</CardTitle></CardHeader><CardContent className="space-y-3">{emails.map((email) => <div key={email.id} className="rounded-lg border border-zinc-200 p-4 dark:border-white/10"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="truncate text-sm font-semibold">{email.subject || "(No subject)"}</p><p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{email.from || "Unknown sender"} · {email.date || "Unknown date"}</p></div><Button variant="ghost" size="icon-sm" onClick={() => toggle(email.id)} aria-label={`Toggle ${email.subject || "email"} selection`}>{selected[email.id] !== false ? <CheckCircle2 /> : ""}</Button></div><p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{email.snippet || "No preview available."}</p>{email.body && <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-zinc-500">View body</summary><p className="mt-2 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{email.body}</p></details>}<p className="mt-2 break-all text-xs text-zinc-400">Message ID: {email.id} · Thread ID: {email.threadId}</p></div>)}{emails.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">No messages were returned from Gmail.</p>}</CardContent></Card>}
    </div>
  )
}
