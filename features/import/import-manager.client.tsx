"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, CircleAlert } from "lucide-react"
import type { ImportResult, ParsedApplication } from "@/lib/import/types"

export function ImportManager({ gmail }: { gmail: ImportResult }) {
  const router = useRouter()
  const [isImporting, setIsImporting] = useState(false)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState<Record<string, boolean>>({})
  const [overrides, setOverrides] = useState<Record<string, Partial<ParsedApplication>>>({})
  const [localApps, setLocalApps] = useState<ParsedApplication[]>(gmail.status === "connected" ? gmail.applications : [])

  const applications = localApps
  const selectedApps = useMemo(() => applications.filter((app) => selected[app.originalEmailId] !== false), [applications, selected])

  const toggle = (id: string) => setSelected((current) => ({ ...current, [id]: current[id] === false }))
  const selectAll = () => setSelected(Object.fromEntries(applications.map((app) => [app.originalEmailId, true])))
  const clearAll = () => setSelected({})

  const toggleEdit = (id: string) => setEditing((c) => ({ ...c, [id]: !c[id] }))
  const applyOverride = (id: string, patch: Partial<ParsedApplication>) => setOverrides((c) => ({ ...c, [id]: { ...(c[id] ?? {}), ...patch } }))

  async function importApplications(apps: ParsedApplication[]) {
    if (!apps.length || isImporting) return 0

    setIsImporting(true)
    try {
      const res = await fetch("/api/import/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applications: apps }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        // Surface the server's reason instead of failing silently, which is
        // what made a rejected import look like nothing had happened.
        toast.error(data.error ?? "Import failed. Please try again.")
        return 0
      }

      const imported: number = data.imported ?? 0
      const skipped: number = data.skipped ?? 0

      const ids = new Set(apps.map((a) => a.originalEmailId))
      setLocalApps((current) => current.filter((a) => !ids.has(a.originalEmailId)))
      setSelected((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !ids.has(k))))

      if (imported > 0) {
        toast.success(
          `Imported ${imported} application${imported === 1 ? "" : "s"}` +
            (skipped > 0 ? ` · skipped ${skipped} already saved` : ""),
        )
      } else if (skipped > 0) {
        toast.info(`Already imported — skipped ${skipped}`)
      }

      // Refresh so the dashboard and applications list pick the new rows up.
      router.refresh()
      return imported
    } catch (error) {
      console.error(error)
      toast.error("Import failed. Please check your connection and try again.")
      return 0
    } finally {
      setIsImporting(false)
    }
  }

  const importSelected = async () => {
    const apps = selectedApps.map((a) => ({ ...a, ...overrides[a.originalEmailId] }))
    await importApplications(apps)
  }

  const importAll = async () => {
    const apps = applications.map((a) => ({ ...a, ...overrides[a.originalEmailId] }))
    await importApplications(apps)
  }

  const ignoreApp = (id: string) => {
    setLocalApps((current) => current.filter((a) => a.originalEmailId !== id))
    setSelected((s) => ({ ...s, [id]: false }))
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-8">
      <div>
        <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">Import</p>
        <h1 className="text-3xl font-semibold tracking-[-0.035em]">Import applications from Gmail</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Showing parsed job applications only. Non-job emails were discarded.</p>
      </div>

      {gmail.status === "connected" && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={selectAll}>Select all</Button>
          <Button variant="outline" size="sm" onClick={clearAll}>Clear selection</Button>
          <Button variant="outline" size="sm" onClick={importSelected} disabled={isImporting || selectedApps.length === 0}>{isImporting ? "Importing…" : "Import"}</Button>
          <Button variant="outline" size="sm" onClick={importAll} disabled={isImporting || applications.length === 0}>Import All</Button>
          <span className="self-center text-sm text-zinc-500">{selectedApps.length} selected</span>
        </div>
      )}

      {gmail.status !== "connected" ? (
        <Card className="border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8">
          <CardContent className="flex items-start gap-3 py-6">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div>
              <p className="font-medium">
                {gmail.status === "not-connected"
                  ? "Connect Google to read Gmail"
                  : gmail.status === "error"
                    ? "Gmail could not be reached"
                    : "Gmail needs your permission"}
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {gmail.status === "not-connected"
                  ? "Sign in with Google to connect your account, then return here."
                  : gmail.message}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-0 bg-white shadow-sm ring-zinc-900/6 dark:bg-zinc-900 dark:ring-white/8">
          <CardHeader>
            <CardTitle>Parsed applications ({applications.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {applications.map((app) => {
              const id = app.originalEmailId
              const isSelected = selected[id] !== false
              const edited = { ...app, ...(overrides[id] ?? {}) }

              return (
                <div key={id} className="rounded-lg border border-zinc-200 p-4 dark:border-white/10">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{edited.company} — {edited.role}</p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{edited.platform} · {edited.source} · {edited.emailSubject}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-xs text-zinc-600">{edited.status}</div>
                      <div className="text-xs text-zinc-500">{edited.appliedDate ?? "-"}</div>
                      <div className="text-xs text-zinc-500">{edited.deadline ?? "-"}</div>
                      <div className="text-xs text-zinc-500">Confidence: {(edited.confidenceScore ?? 0).toFixed(2)}</div>
                      <Button variant="ghost" size="icon-sm" onClick={() => toggle(id)} aria-label={`Toggle ${edited.company} selection`}>
                        {isSelected ? <CheckCircle2 /> : ""}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleEdit(id)}>{editing[id] ? "Done" : "Edit"}</Button>
                      <Button variant="ghost" size="sm" onClick={() => ignoreApp(id)}>Ignore</Button>
                      <Button variant="default" size="sm" onClick={() => importApplications([edited])}>Import</Button>
                    </div>
                  </div>

                  <div className="mt-3">
                    {editing[id] ? (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input className="input" value={edited.company} onChange={(e) => applyOverride(id, { company: e.target.value })} />
                        <input className="input" value={edited.role} onChange={(e) => applyOverride(id, { role: e.target.value })} />
                        <input className="input" value={edited.status} onChange={(e) => applyOverride(id, { status: e.target.value })} />
                        <input className="input" value={edited.platform} onChange={(e) => applyOverride(id, { platform: e.target.value })} />
                        <input className="input" value={edited.appliedDate ?? ""} onChange={(e) => applyOverride(id, { appliedDate: e.target.value })} />
                        <input className="input" value={edited.deadline ?? ""} onChange={(e) => applyOverride(id, { deadline: e.target.value })} />
                      </div>
                    ) : (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs font-medium text-zinc-500">Details</summary>
                        <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-300 space-y-1">
                          <div><strong>Location:</strong> {edited.location ?? "-"}</div>
                          <div><strong>Salary:</strong> {edited.salary ?? "-"}</div>
                          <div><strong>Interview date:</strong> {edited.interviewDate ?? "-"}</div>
                          <div><strong>Recruiter email:</strong> {edited.recruiterEmail ?? "-"}</div>
                          <div><strong>Job URL:</strong> {edited.jobUrl ? <a className="text-primary underline" href={edited.jobUrl} target="_blank" rel="noreferrer">Link</a> : "-"}</div>
                          <div><strong>Original email (ID):</strong> {edited.originalEmailId}</div>
                          <div><strong>Notes:</strong> {edited.notes ?? "-"}</div>
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              )
            })}

            {applications.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">No parsed job applications were returned from Gmail.</p>}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
