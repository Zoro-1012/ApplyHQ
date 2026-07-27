"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { Application } from "@prisma/client"
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ListFilter,
  Loader2,
  Pencil,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { deleteApplications, updateApplicationsStatus } from "@/app/applications/actions"
import { ApplicationDialog } from "@client/features/applications/application-dialog"
import { DeleteApplicationDialog } from "@client/features/applications/delete-application-dialog"
import { Badge } from "@client/components/ui/badge"
import { Button } from "@client/components/ui/button"
import { EmptyState } from "@client/components/ui/empty-state"
import { Input } from "@client/components/ui/input"
import { PremiumCard, PremiumCardContent } from "@client/components/ui/premium-card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@client/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@client/components/ui/table"
import { applicationStatuses } from "@shared/application-schema"
import { statusBadgeStyle } from "@shared/status-styles"

const PAGE_SIZE = 25

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(date),
  )

function companyInitial(company: string) {
  return company.charAt(0).toUpperCase()
}

/** A small square checkbox that reads correctly to screen readers. */
function SelectBox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={label}
      onClick={onChange}
      className={`flex size-[18px] shrink-0 items-center justify-center rounded border transition-colors duration-200 ${
        checked || indeterminate
          ? "border-[#471eff] bg-[#471eff] text-white"
          : "border-white/[0.16] text-transparent hover:border-white/30"
      }`}
    >
      {indeterminate ? <span className="h-0.5 w-2.5 rounded bg-white" /> : <Check className="size-3" />}
    </button>
  )
}

export function ApplicationsClient({ applications }: { applications: Application[] }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<string | null>("all")
  const [platform, setPlatform] = useState<string | null>("all")
  const [sort, setSort] = useState<string | null>("newest")
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isPending, startTransition] = useTransition()

  const platforms = useMemo(
    () => [...new Set(applications.map((item) => item.platform))].sort(),
    [applications],
  )

  const rows = useMemo(
    () =>
      applications
        .filter((item) => {
          const matchesSearch = `${item.company} ${item.role}`
            .toLowerCase()
            .includes(query.toLowerCase())
          return (
            matchesSearch &&
            (status === "all" || item.status === status) &&
            (platform === "all" || item.platform === platform)
          )
        })
        .sort((a, b) =>
          sort === "oldest"
            ? a.appliedAt.getTime() - b.appliedAt.getTime()
            : b.appliedAt.getTime() - a.appliedAt.getTime(),
        ),
    [applications, platform, query, sort, status],
  )

  // Rendering a hundred rows at once made the page heavy and unscannable.
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visible = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const filtered = query || status !== "all" || platform !== "all" || sort !== "newest"

  const clearFilters = () => {
    setQuery("")
    setStatus("all")
    setPlatform("all")
    setSort("newest")
    setPage(1)
  }

  const update = <T,>(setter: (value: T) => void, value: T) => {
    setter(value)
    setPage(1)
  }

  const toggleOne = (id: string) =>
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const visibleIds = visible.map((item) => item.id)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id))
  const someVisibleSelected = visibleIds.some((id) => selectedIds.has(id)) && !allVisibleSelected

  const toggleAllVisible = () =>
    setSelectedIds((current) => {
      const next = new Set(current)
      if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id))
      else visibleIds.forEach((id) => next.add(id))
      return next
    })

  const selectedCount = selectedIds.size

  const bulkDelete = () =>
    startTransition(async () => {
      const ids = [...selectedIds]
      const result = await deleteApplications(ids)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(`Deleted ${result.deleted} application${result.deleted === 1 ? "" : "s"}`)
      setSelectedIds(new Set())
      router.refresh()
    })

  const bulkStatus = (nextStatus: string) =>
    startTransition(async () => {
      const ids = [...selectedIds]
      const result = await updateApplicationsStatus(ids, nextStatus)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(`Moved ${result.updated} to ${nextStatus}`)
      setSelectedIds(new Set())
      router.refresh()
    })

  return (
    <PremiumCard>
      <PremiumCardContent className="px-0 pb-0">
        <div className="space-y-4 border-b border-white/[0.06] px-6 py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#6e7386]" />
              <Input
                value={query}
                onChange={(event) => update(setQuery, event.target.value)}
                placeholder="Search company or role..."
                className="pl-11"
                aria-label="Search applications by company or role"
              />
            </div>
            <ApplicationDialog />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-2 text-xs font-medium text-[#6e7386] sm:flex">
              <SlidersHorizontal className="size-3.5" />
              Filters
            </span>
            <Select value={status} onValueChange={(value) => update(setStatus, value)}>
              <SelectTrigger className="h-10 w-40" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {applicationStatuses.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={platform} onValueChange={(value) => update(setPlatform, value)}>
              <SelectTrigger className="h-10 w-40" aria-label="Filter by platform">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All platforms</SelectItem>
                {platforms.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(value) => update(setSort, value)}>
              <SelectTrigger className="h-10 w-40" aria-label="Sort by applied date">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-10 text-[#9fa5b5]">
                <X />
                Clear
              </Button>
            )}
            <span aria-live="polite" className="ml-auto text-xs text-[#6e7386]">
              {rows.length} {rows.length === 1 ? "application" : "applications"}
            </span>
          </div>
        </div>

        {/* Bulk bar replaces the filter row only while something is selected. */}
        {selectedCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] bg-[#471eff]/[0.06] px-6 py-3">
            <span className="text-sm font-medium text-white">
              {selectedCount} selected
            </span>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
              Clear selection
            </Button>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Select value={null} onValueChange={(value) => value && bulkStatus(value)}>
                <SelectTrigger className="h-9 w-44" aria-label="Move selected to status">
                  <SelectValue placeholder="Move to…" />
                </SelectTrigger>
                <SelectContent>
                  {applicationStatuses.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="destructive" size="sm" onClick={bulkDelete} disabled={isPending}>
                {isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
                Delete
              </Button>
            </div>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-6">
                <SelectBox
                  checked={allVisibleSelected}
                  indeterminate={someVisibleSelected}
                  onChange={toggleAllVisible}
                  label="Select all on this page"
                />
              </TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="hidden md:table-cell">Platform</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Applied</TableHead>
              <TableHead className="pr-6 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((item) => (
              <TableRow key={item.id} className="group" data-selected={selectedIds.has(item.id)}>
                <TableCell className="pl-6">
                  <SelectBox
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleOne(item.id)}
                    label={`Select ${item.company}`}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="gradient-primary flex size-10 items-center justify-center rounded-xl text-sm font-medium text-white">
                      {companyInitial(item.company)}
                    </span>
                    <span className="font-medium text-white">{item.company}</span>
                  </div>
                </TableCell>
                <TableCell className="text-[#9fa5b5]">{item.role}</TableCell>
                <TableCell className="hidden md:table-cell">{item.platform}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={`h-7 rounded-full border px-3 ${statusBadgeStyle(item.status)}`}
                  >
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell className="hidden lg:table-cell">{formatDate(item.appliedAt)}</TableCell>
                <TableCell className="pr-6">
                  <div className="flex justify-end gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                    <ApplicationDialog
                      application={item}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.company}`}>
                          <Pencil />
                        </Button>
                      }
                    />
                    {item.jobUrl && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        render={<a href={item.jobUrl} target="_blank" rel="noreferrer" />}
                        aria-label={`Open ${item.company} job posting`}
                      >
                        <ExternalLink />
                      </Button>
                    )}
                    <DeleteApplicationDialog application={item} onOptimisticDelete={() => undefined} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7}>
                  <EmptyState
                    icon={ListFilter}
                    title={
                      applications.length === 0
                        ? "Start your application tracker"
                        : "No matching applications"
                    }
                    description={
                      applications.length === 0
                        ? "Add your first opportunity to build a clear view of your job search."
                        : "Try changing your search or filters to find what you need."
                    }
                    action={
                      applications.length === 0 ? (
                        <ApplicationDialog trigger={<Button size="sm">Add application</Button>} />
                      ) : (
                        <Button variant="glass" size="sm" onClick={clearFilters}>
                          Clear filters
                        </Button>
                      )
                    }
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/[0.06] px-6 py-4">
            <span className="text-xs text-[#6e7386] tabular-nums">
              {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, rows.length)} of{" "}
              {rows.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="glass"
                size="sm"
                onClick={() => setPage(safePage - 1)}
                disabled={safePage === 1}
                aria-label="Previous page"
              >
                <ChevronLeft />
                Previous
              </Button>
              <span className="text-xs text-[#9fa5b5] tabular-nums">
                {safePage} / {totalPages}
              </span>
              <Button
                variant="glass"
                size="sm"
                onClick={() => setPage(safePage + 1)}
                disabled={safePage === totalPages}
                aria-label="Next page"
              >
                Next
                <ChevronRight />
              </Button>
            </div>
          </div>
        )}
      </PremiumCardContent>
    </PremiumCard>
  )
}
