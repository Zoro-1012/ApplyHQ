"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { ArrowUpRight, Filter, Inbox, Search, Sparkles } from "lucide-react"

import { Badge } from "@client/components/ui/badge"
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
import type { DashboardData } from "@server/dashboard/queries"

import { DashboardInsights, DashboardWorkstreams } from "./dashboard-insights"
import { QuickActions } from "./quick-actions"
import { StatCard } from "./stat-card"
import { StatusBadge } from "./status-badge"

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function formatDate() {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date())
}

export function Dashboard({ data }: { data: DashboardData }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<string | null>("all")

  const filtered = useMemo(
    () =>
      data.recent.filter(
        (item) =>
          (status === "all" || item.status === status) &&
          `${item.company} ${item.role} ${item.platform}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [data.recent, query, status]
  )

  return (
    <div className="mx-auto max-w-7xl">
      <motion.section
        initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 flex flex-col gap-6 border-b border-white/[0.06] pb-8 lg:flex-row lg:items-end lg:justify-between"
      >
        <div>
          <div className="flex items-center gap-2 text-sm text-[#6e7386]">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#00d084] opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-[#00d084]" />
            </span>
            {formatDate()}
          </div>
          <h1 className="mt-3 text-4xl font-medium tracking-[-0.03em] text-white sm:text-5xl">
            {getGreeting()}, {data.firstName}.
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[#9fa5b5]">
            A focused view of every opportunity in your pipeline — powered by AI
            automation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" render={<Link href="/import" />}>
            <Sparkles className="text-[#c50eff]" />
            Import with AI
          </Button>
          <Button variant="glass" size="sm" render={<Link href="#analytics" />}>
            <ArrowUpRight />
            View insights
          </Button>
        </div>
      </motion.section>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {data.stats.map((stat, index) => (
          <StatCard key={stat.label} stat={stat} index={index} />
        ))}
      </section>

      <QuickActions />

      <DashboardInsights
        volume={data.volume}
        platforms={data.platforms}
        platformGradient={data.platformGradient}
        totalApplications={data.totalApplications}
      />

      <DashboardWorkstreams
        deadlines={data.deadlines}
        interviews={data.interviews}
        activity={data.activity}
      />

      <motion.section
        id="applications"
        initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
        whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mt-8"
      >
        <PremiumCard>
          <PremiumCardHeader className="flex flex-col gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <PremiumCardTitle>Recent applications</PremiumCardTitle>
              <PremiumCardDescription className="mt-1">
                Track every opportunity in one place.
              </PremiumCardDescription>
            </div>
            <Badge variant="secondary" className="border border-white/[0.08]">
              {filtered.length} shown
            </Badge>
          </PremiumCardHeader>

          <PremiumCardContent className="px-0 pb-0">
            <div className="flex flex-col gap-3 border-b border-white/[0.06] px-6 py-5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#6e7386]" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search applications..."
                  className="pl-11"
                />
              </div>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-11 w-full sm:w-44">
                  <Filter className="size-4 text-[#6e7386]" />
                  <SelectValue placeholder="All statuses" />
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
            </div>

            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Company</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">Platform</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden pr-6 text-right sm:table-cell">
                    Applied date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer transition-colors duration-150"
                  >
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex size-10 items-center justify-center rounded-xl text-xs font-medium text-white ring-1 ring-white/[0.06] ${item.accent}`}
                        >
                          {item.initial}
                        </span>
                        <span className="font-medium text-white">
                          {item.company}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-45 truncate text-[#9fa5b5] sm:max-w-none">
                      {item.role}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {item.platform}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="hidden pr-6 text-right tabular-nums sm:table-cell">
                      {item.appliedDate}
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5}>
                      <EmptyState
                        icon={Inbox}
                        title={
                          data.totalApplications === 0
                            ? "No applications yet"
                            : "No applications match your search"
                        }
                        description={
                          data.totalApplications === 0
                            ? "Import from Gmail to fill your pipeline automatically, or add one by hand."
                            : "Try adjusting your filters or search terms to find what you're looking for."
                        }
                        action={
                          data.totalApplications === 0 ? (
                            <Button
                              variant="glass"
                              size="sm"
                              render={<Link href="/import" />}
                            >
                              <Sparkles className="text-[#c50eff]" />
                              Import from Gmail
                            </Button>
                          ) : (
                            <Button
                              variant="glass"
                              size="sm"
                              onClick={() => {
                                setQuery("")
                                setStatus("all")
                              }}
                            >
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
      </motion.section>
    </div>
  )
}
