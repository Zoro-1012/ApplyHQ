"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  CheckCircle2,
  CircleAlert,
  Inbox,
  Loader2,
  RefreshCw,
  Settings2,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react"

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
import { scanMailboxes } from "@/app/import/actions"
import type { ConfigCheck } from "@server/config/health"
import type {
  CombinedImportPreview,
  ParsedApplication,
  ProviderPreview,
} from "@shared/import-types"

/** Headline, detail and the action that resolves it, per provider state. */
function describe(preview: ProviderPreview): { title: string; detail: string; fixable: boolean } {
  const signIn = preview.label === "Gmail" ? "Google" : "Microsoft"

  switch (preview.status) {
    case "not-configured":
      return {
        title: `${preview.label} is not set up`,
        detail: preview.message ?? "",
        fixable: false,
      }
    case "not-connected":
      return {
        title: `Connect ${preview.label}`,
        detail: `Sign in with ${signIn} to scan this mailbox for applications.`,
        fixable: true,
      }
    case "reauth-required":
      return {
        title: `${preview.label} connection expired`,
        detail: preview.message ?? `Reconnect ${signIn} to resume importing.`,
        fixable: true,
      }
    case "permission-required":
      return {
        title: `${preview.label} needs permission`,
        detail: preview.message ?? "",
        fixable: true,
      }
    case "error":
      return {
        title: `${preview.label} could not be read`,
        detail: preview.message ?? "",
        fixable: true,
      }
    default:
      return { title: preview.label, detail: "", fixable: false }
  }
}

function ProviderNotice({ preview }: { preview: ProviderPreview }) {
  const { title, detail, fixable } = describe(preview)
  const blocked = preview.status === "not-configured"

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
      {blocked ? (
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-[#ff5a6a]" />
      ) : (
        <CircleAlert className="mt-0.5 size-5 shrink-0 text-[#ffb547]" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="mt-1 text-sm text-[#9fa5b5]">{detail}</p>
        {fixable && (
          <Button
            variant="glass"
            size="sm"
            className="mt-3"
            render={<Link href="/settings" />}
          >
            <Settings2 className="size-4" />
            {preview.status === "not-connected" ? "Connect" : "Reconnect"}
          </Button>
        )}
      </div>
    </div>
  )
}

export function ImportManager({
  initialState,
  configProblems,
  junkCount,
}: {
  initialState: CombinedImportPreview
  configProblems: ConfigCheck[]
  junkCount: number
}) {
  const router = useRouter()
  const [state, setState] = useState(initialState)
  const [hasScanned, setHasScanned] = useState(false)
  const [isScanning, startScan] = useTransition()
  const [isImporting, setIsImporting] = useState(false)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState<Record<string, boolean>>({})
  const [overrides, setOverrides] = useState<Record<string, Partial<ParsedApplication>>>({})
  const [applications, setApplications] = useState<ParsedApplication[]>([])

  const selectedApps = useMemo(
    () => applications.filter((app) => selected[app.originalEmailId] !== false),
    [applications, selected],
  )

  const ready = state.providers.filter((p) => p.status === "idle" || p.status === "connected")
  const blocked = state.providers.filter((p) => p.status !== "idle" && p.status !== "connected")
  const scans = state.providers.map((p) => p.scan).filter(Boolean)
  // A configured key that gets rejected is the same silent failure as no key,
  // so the scan reports whether the AI actually returned anything.
  const aiProblem = scans.find((scan) => scan?.aiProblem)?.aiProblem
  const aiWorked = scans.some((scan) => scan?.aiWorked)
  const totals = scans.reduce(
    (sum, scan) => ({
      scanned: sum.scanned + (scan?.scanned ?? 0),
      matched: sum.matched + (scan?.matched ?? 0),
      duplicates: sum.duplicates + (scan?.duplicates ?? 0),
    }),
    { scanned: 0, matched: 0, duplicates: 0 },
  )

  const runScan = () =>
    startScan(async () => {
      try {
        const result = await scanMailboxes()
        setState(result)
        setApplications(result.applications)
        setSelected({})
        setHasScanned(true)

        const found = result.applications.length
        toast[found > 0 ? "success" : "info"](
          found > 0
            ? `Found ${found} new application${found === 1 ? "" : "s"}`
            : "No new applications found",
        )
      } catch (error) {
        console.error(error)
        toast.error("Scan failed. Please try again.")
      }
    })

  const toggle = (id: string) => setSelected((current) => ({ ...current, [id]: current[id] === false }))
  const selectAll = () => setSelected(Object.fromEntries(applications.map((a) => [a.originalEmailId, true])))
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
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-[#6e7386]">Import</p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
            Import applications
          </h1>
          <p className="mt-3 max-w-xl text-base text-[#9fa5b5]">
            {ready.length > 0
              ? `Scan ${ready.map((p) => p.label).join(" and ")} for job-related mail. Nothing is saved until you choose it.`
              : "Connect a mailbox and ApplyHQ will find your applications automatically."}
          </p>
        </div>
        {ready.length > 0 && (
          <Button onClick={runScan} disabled={isScanning}>
            {isScanning ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            {isScanning ? "Scanning…" : hasScanned ? "Scan again" : "Scan mailbox"}
          </Button>
        )}
      </div>

      {/* Configuration problems come first: nothing below works without them. */}
      {configProblems.map((problem) => (
        <div
          key={problem.key}
          className="flex items-start gap-3 rounded-2xl border border-[#ffb547]/20 bg-[#ffb547]/[0.06] p-4"
        >
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-[#ffb547]" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">{problem.label} is not configured</p>
            <p className="mt-1 text-sm text-[#9fa5b5]">{problem.impact}</p>
            <p className="mt-1 text-xs text-[#6e7386]">{problem.remedy}</p>
          </div>
        </div>
      ))}

      {junkCount > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
          <Trash2 className="mt-0.5 size-5 shrink-0 text-[#9fa5b5]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">
              {junkCount} unparsed application{junkCount === 1 ? "" : "s"} from an earlier import
            </p>
            <p className="mt-1 text-sm text-[#9fa5b5]">
              These were saved as &ldquo;Unknown&rdquo; before the parser could reject them. They
              clutter your pipeline and skew the dashboard.
            </p>
            <Button variant="glass" size="sm" className="mt-3" render={<Link href="/settings#cleanup" />}>
              Review and remove
            </Button>
          </div>
        </div>
      )}

      {blocked.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {blocked.map((item) => (
            <ProviderNotice key={item.provider} preview={item} />
          ))}
        </div>
      )}

      {/* A key that is set but rejected fails exactly like no key at all, so
          say so explicitly rather than quietly returning fewer results. */}
      {aiProblem && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#ff5a6a]/20 bg-[#ff5a6a]/[0.06] p-4">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-[#ff5a6a]" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">AI parser did not run</p>
            <p className="mt-1 text-sm text-[#9fa5b5]">{aiProblem}</p>
            <p className="mt-1 text-xs text-[#6e7386]">
              Results below came from keyword matching, which finds far fewer applications.
            </p>
          </div>
        </div>
      )}

      {hasScanned && (
        <PremiumCard>
          <PremiumCardHeader className="flex flex-col gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <PremiumCardTitle>
                {applications.length} new application{applications.length === 1 ? "" : "s"}
              </PremiumCardTitle>
              {/* Without these numbers "0 found" is indistinguishable from a
                  mailbox that was never read. */}
              <PremiumCardDescription className="mt-1">
                Read {totals.scanned} message{totals.scanned === 1 ? "" : "s"} ·{" "}
                {totals.matched} job-related · {totals.scanned - totals.matched} not job-related
                {totals.duplicates > 0 && ` · ${totals.duplicates} already saved`}
                {aiWorked ? " · AI parser" : " · keyword parser"}
              </PremiumCardDescription>
            </div>
            {applications.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="glass" size="sm" onClick={selectAll}>
                  Select all
                </Button>
                <Button variant="glass" size="sm" onClick={clearAll}>
                  Clear
                </Button>
                <Button size="sm" onClick={importSelected} disabled={isImporting || selectedApps.length === 0}>
                  {isImporting && <Loader2 className="animate-spin" />}
                  Import {selectedApps.length > 0 ? selectedApps.length : ""}
                </Button>
                <Button variant="glass" size="sm" onClick={importAll} disabled={isImporting}>
                  Import all
                </Button>
              </div>
            )}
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
                              <a className="text-[#9fa5ff] underline" href={edited.jobUrl} target="_blank" rel="noreferrer">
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
                description={
                  totals.scanned === 0
                    ? "No messages were read. Check that the mailbox is connected."
                    : state.aiEnabled
                      ? `Read ${totals.scanned} messages and none were new job applications.`
                      : `Read ${totals.scanned} messages. Without a Gemini key only obvious matches are found — add one to catch the rest.`
                }
              />
            )}
          </PremiumCardContent>
        </PremiumCard>
      )}

      {!hasScanned && ready.length > 0 && (
        <PremiumCard>
          <PremiumCardContent className="py-4">
            <EmptyState
              icon={Sparkles}
              title="Ready to scan"
              description={`ApplyHQ will read the most recent messages in ${ready
                .map((p) => p.label)
                .join(" and ")}, keep the job-related ones, and show them here for review.`}
              action={
                <Button onClick={runScan} disabled={isScanning}>
                  {isScanning ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                  {isScanning ? "Scanning…" : "Scan mailbox"}
                </Button>
              }
            />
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
