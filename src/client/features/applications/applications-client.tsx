"use client"

import { useMemo, useState } from "react"
import type { Application } from "@prisma/client"
import {
  ExternalLink,
  ListFilter,
  Pencil,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react"

import { ApplicationDialog } from "@client/features/applications/application-dialog"
import { DeleteApplicationDialog } from "@client/features/applications/delete-application-dialog"
import { Badge } from "@client/components/ui/badge"
import { Button } from "@client/components/ui/button"
import { EmptyState } from "@client/components/ui/empty-state"
import { Input } from "@client/components/ui/input"
import {
  PremiumCard,
  PremiumCardContent,
} from "@client/components/ui/premium-card"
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

const statuses = applicationStatuses

const badgeStyles: Record<string, string> = {
  "Recruiter Outreach": "bg-[#00b8d9]/10 text-[#4fd8ef] border-[#00b8d9]/20",
  Applied: "bg-[#471eff]/10 text-[#9fa5ff] border-[#471eff]/20",
  "Resume Viewed": "bg-[#2f80ed]/10 text-[#7fb0f5] border-[#2f80ed]/20",
  OA: "bg-[#ffb547]/10 text-[#ffb547] border-[#ffb547]/20",
  Interview: "bg-[#c50eff]/10 text-[#e099ff] border-[#c50eff]/20",
  "HR Round": "bg-[#e879f9]/10 text-[#f0abfc] border-[#e879f9]/20",
  "Manager Round": "bg-[#818cf8]/10 text-[#a5b4fc] border-[#818cf8]/20",
  Offer: "bg-[#00d084]/10 text-[#00d084] border-[#00d084]/20",
  Rejected: "bg-[#ff5a6a]/10 text-[#ff5a6a] border-[#ff5a6a]/20",
  Ghosted: "bg-white/[0.06] text-[#9fa5b5] border-white/[0.08]",
  Withdrawn: "bg-[#f59e0b]/10 text-[#fbbf24] border-[#f59e0b]/20",
}

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date))

function companyInitial(company: string) {
  return company.charAt(0).toUpperCase()
}

export function ApplicationsClient({
  applications,
}: {
  applications: Application[]
}) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<string | null>("all")
  const [platform, setPlatform] = useState<string | null>("all")
  const [sort, setSort] = useState<string | null>("newest")

  const platforms = useMemo(
    () => [...new Set(applications.map((item) => item.platform))].sort(),
    [applications]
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
            : b.appliedAt.getTime() - a.appliedAt.getTime()
        ),
    [applications, platform, query, sort, status]
  )

  const clearFilters = () => {
    setQuery("")
    setStatus("all")
    setPlatform("all")
    setSort("newest")
  }

  const filtered =
    query || status !== "all" || platform !== "all" || sort !== "newest"

  return (
    <PremiumCard>
      <PremiumCardContent className="px-0 pb-0">
        <div className="space-y-4 border-b border-white/[0.06] px-6 py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#6e7386]" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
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
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger
                className="h-10 w-36"
                aria-label="Filter by status"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {statuses.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger
                className="h-10 w-40"
                aria-label="Filter by platform"
              >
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
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger
                className="h-10 w-40"
                aria-label="Sort by applied date"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
            {filtered && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-10 text-[#9fa5b5]"
              >
                <X />
                Clear
              </Button>
            )}
            <span
              aria-live="polite"
              className="ml-auto text-xs text-[#6e7386]"
            >
              {rows.length}{" "}
              {rows.length === 1 ? "application" : "applications"}
            </span>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-6">Company</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="hidden md:table-cell">Platform</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Applied</TableHead>
              <TableHead className="pr-6 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((item) => (
              <TableRow key={item.id} className="group">
                <TableCell className="pl-6">
                  <div className="flex items-center gap-3">
                    <span className="gradient-primary flex size-10 items-center justify-center rounded-xl text-sm font-medium text-white">
                      {companyInitial(item.company)}
                    </span>
                    <span className="font-medium text-white">{item.company}</span>
                  </div>
                </TableCell>
                <TableCell className="text-[#9fa5b5]">{item.role}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {item.platform}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={`h-7 rounded-full border px-3 ${badgeStyles[item.status] ?? badgeStyles.Applied}`}
                  >
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {formatDate(item.appliedAt)}
                </TableCell>
                <TableCell className="pr-6">
                  <div className="flex justify-end gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                    <ApplicationDialog
                      application={item}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${item.company}`}
                        >
                          <Pencil />
                        </Button>
                      }
                    />
                    {item.jobUrl && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        render={
                          <a
                            href={item.jobUrl}
                            target="_blank"
                            rel="noreferrer"
                          />
                        }
                        aria-label={`Open ${item.company} job posting`}
                      >
                        <ExternalLink />
                      </Button>
                    )}
                    <DeleteApplicationDialog
                      application={item}
                      onOptimisticDelete={() => undefined}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6}>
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
                        <ApplicationDialog
                          trigger={<Button size="sm">Add application</Button>}
                        />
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
      </PremiumCardContent>
    </PremiumCard>
  )
}
