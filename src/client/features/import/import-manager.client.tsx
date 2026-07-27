"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { CheckCircle2, CircleAlert, Inbox, Loader2, Sparkles } from "lucide-react"

import { Button } from "@client/components/ui/button"
import { EmptyState } from "@client/components/ui/empty-state"
import { Input } from "@client/components/ui/input"
import {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
} from "@client/components/ui/premium-card"
import { StatusBadge } from "@client/features/dashboard/status-badge"
import type { CombinedImportPreview, ParsedApplication, ProviderPreview } from "@shared/import-types"

function providerHeadline(preview: ProviderPreview): string {
  if (preview.status === "not-connected") return `Connect ${preview.label}`
  if (preview.status === "error") return `${preview.label} could not be reached`
  return `${preview.label} needs your permission`
}

function providerDetail(preview: ProviderPreview): string {
  if (preview.status === "not-connected") {
    return `Sign in with ${preview.label === "Gmail" ? "Google" : "Microsoft"} to scan this mailbox for applications.`
  }
  return preview.message ?? ""
}

/** One notice per mailbox that is not ready, so a working provider is never
 *  hidden behind a broken one. */
function ProviderNotice({ preview }: { preview: ProviderPreview }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
      <CircleAlert className="mt-0.5 size-5 shrink-0 text-[#ffb547]" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{providerHeadline(preview)}</p>
        <p className="mt-1 text-sm text-[#9fa5b5]">{providerDetail(preview)}</p>
      </div>
    </div>
  )
}

export function ImportManager({ preview }: { preview: CombinedImportPreview }) {
  const router = useRouter()
  const [isImporting, setIsImporting] = useState(false)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState<Record<string, boolean>>({})
  const [overrides, setOverrides] = useState<Record<string, Partial<ParsedApplication>>>({})
  const [applications, setApplications] = useState<ParsedApplication[]>(preview.applications)

  const selectedApps = useMemo(
    () => applications.filter((app) => selected[app.originalEmailId] !== false),
    [applications, selected],
  )

  const unavailable = preview.providers.filter((item) => item.status !== "connected")
  const connected = preview.providers.filter((item) => item.status === "connected")

  const toggle = (id: string) => setSelected((current) => ({ ...current, [id]: current[id] === false }))
  const selectAll = () => setSelected(Object.fromEntries(applications.map((app) => [app.originalEmailId, true])))
  const clearAll = () => setSelected({})

  const toggleEdit = (id: string) => setEditing((c) => ({ ...c, [id]: !c[id] }))
  const applyOverride = (id: string, patch: Partial<ParsedApplication>) =>
    setOverrides((c) => ({ ...c, [id]: { ...(c[id] ?? {}), ...patch } }))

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
      setApplications((current) => current.filter((a) => !ids.has(a.originalEmailId)))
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

  const importSelected = () =>
    importApplications(selectedApps.map((a) => ({ ...a, ...overrides[a.originalEmailId] })))

  const importAll = () =>
    importApplications(applications.map((a) => ({ ...a, ...overrides[a.originalEmailId] })))

  const ignoreApp = (id: string) => {
    setApplications((current) => current.filter((a) => a.originalEmailId !== id))
    setSelected((s) => ({ ...s, [id]: false }))
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="mb-2">
        <p className="text-sm text-[#6e7386]">Import</p>
        <h1 className="mt-3 text-4xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
          Import applications
        </h1>
        <p className="mt-3 max-w-xl text-base text-[#9fa5b5]">
          {connected.length > 0
            ? `Scanning ${connected.map((p) => p.label).join(" and ")}. Only job-related mail is shown — everything else is discarded.`
            : "Connect a mailbox and ApplyHQ will find your applications automatically."}
        </p>
      </div>

      {unavailable.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {unavailable.map((item) => (
            <ProviderNotice key={item.provider} preview={item} />
          ))}
        </div>
      )}

      {connected.length > 0 && (
        <PremiumCard>
          <PremiumCardHeader className="flex flex-col gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <PremiumCardTitle>Parsed applications ({applications.length})</PremiumCardTitle>
              <PremiumCardDescription className="mt-1">
                Review before saving. Edit anything the parser got wrong.
              </PremiumCardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="glass" size="sm" onClick={selectAll} disabled={applications.length === 0}>
                Select all
              </Button>
              <Button variant="glass" size="sm" onClick={clearAll} disabled={applications.length === 0}>
                Clear
              </Button>
              <Button size="sm" onClick={importSelected} disabled={isImporting || selectedApps.length === 0}>
                {isImporting && <Loader2 className="animate-spin" />}
                Import {selectedApps.length > 0 ? selectedApps.length : ""}
              </Button>
              <Button variant="glass" size="sm" onClick={importAll} disabled={isImporting || applications.length === 0}>
                Import all
              </Button>
            </div>
          </PremiumCardHeader>

          <PremiumCardContent className="space-y-3 pt-6">
            {applications.map((app) => {
              const id = app.originalEmailId
              const isSelected = selected[id] !== false
              const edited = { ...app, ...(overrides[id] ?? {}) }

              return (
                <div
                  key={id}
                  className={`rounded-2xl border p-4 transition-colors duration-200 ${
                    isSelected
                      ? "border-[#471eff]/30 bg-white/[0.04]"
                      : "border-white/[0.06] bg-white/[0.02]"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggle(id)}
                        aria-label={`${isSelected ? "Deselect" : "Select"} ${edited.company}`}
                        aria-pressed={isSelected}
                        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ${
                          isSelected
                            ? "border-[#471eff] bg-[#471eff] text-white"
                            : "border-white/[0.16] text-transparent hover:border-white/30"
                        }`}
                      >
                        <CheckCircle2 className="size-3.5" />
                      </button>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {edited.company} — {edited.role}
                        </p>
                        <p className="mt-1 truncate text-xs text-[#6e7386]">
                          {edited.platform} · {edited.source} · {edited.emailSubject}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={edited.status} />
                      <span className="text-xs text-[#6e7386] tabular-nums">
                        {Math.round((edited.confidenceScore ?? 0) * 100)}% sure
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => toggleEdit(id)}>
                        {editing[id] ? "Done" : "Edit"}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => ignoreApp(id)}>
                        Ignore
                      </Button>
                      <Button size="sm" disabled={isImporting} onClick={() => importApplications([edited])}>
                        Import
                      </Button>
                    </div>
                  </div>

                  {editing[id] ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <Field label="Company" value={edited.company} onChange={(v) => applyOverride(id, { company: v })} />
                      <Field label="Role" value={edited.role} onChange={(v) => applyOverride(id, { role: v })} />
                      <Field label="Platform" value={edited.platform} onChange={(v) => applyOverride(id, { platform: v })} />
                      <Field label="Status" value={edited.status} onChange={(v) => applyOverride(id, { status: v })} />
                      <Field label="Applied" type="date" value={edited.appliedDate ?? ""} onChange={(v) => applyOverride(id, { appliedDate: v })} />
                      <Field label="Deadline" type="date" value={edited.deadline ?? ""} onChange={(v) => applyOverride(id, { deadline: v })} />
                    </div>
                  ) : (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs font-medium text-[#6e7386] hover:text-[#9fa5b5]">
                        Details
                      </summary>
                      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                        <Detail label="Applied" value={edited.appliedDate} />
                        <Detail label="Deadline" value={edited.deadline} />
                        <Detail label="Interview" value={edited.interviewDate} />
                        <Detail label="Location" value={edited.location} />
                        <Detail label="Salary" value={edited.salary} />
                        <Detail label="Recruiter" value={edited.recruiterEmail} />
                        <Detail label="Notes" value={edited.notes} />
                        {edited.jobUrl && (
                          <div className="flex gap-2">
                            <dt className="text-[#6e7386]">Job URL</dt>
                            <dd>
                              <a
                                className="text-[#9fa5ff] underline"
                                href={edited.jobUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Open
                              </a>
                            </dd>
                          </div>
                        )}
                      </dl>
                    </details>
                  )}
                </div>
              )
            })}

            {applications.length === 0 && (
              <EmptyState
                icon={Inbox}
                title="Nothing new to import"
                description="Every job application found in your mailbox has already been saved. New mail will show up here."
                action={
                  <Button variant="glass" size="sm" onClick={() => router.refresh()}>
                    <Sparkles className="text-[#c50eff]" />
                    Scan again
                  </Button>
                }
              />
            )}
          </PremiumCardContent>
        </PremiumCard>
      )}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
}) {
  return (
    <label className="grid gap-1.5 text-xs font-medium text-[#9fa5b5]">
      {label}
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-[#6e7386]">{label}</dt>
      <dd className="min-w-0 truncate text-[#9fa5b5]">{value}</dd>
    </div>
  )
}
