"use client"

import { useMemo, useState } from "react"
import type { Application } from "@prisma/client"

export type SortColumn = "company" | "role" | "platform" | "status" | "appliedAt"
type SortDirection = "asc" | "desc"
const pageSize = 10

export function useApplicationTable(applications: Application[]) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [platform, setPlatform] = useState("all")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [sort, setSort] = useState<{ column: SortColumn; direction: SortDirection }>({ column: "appliedAt", direction: "desc" })
  const [page, setPage] = useState(1)
  const platforms = useMemo(() => [...new Set(applications.map((item) => item.platform))].sort(), [applications])
  const rows = useMemo(() => applications.filter((item) => {
    const searchable = `${item.company} ${item.role} ${item.platform}`.toLowerCase()
    const date = item.appliedAt.toISOString().slice(0, 10)
    return searchable.includes(query.toLowerCase()) && (status === "all" || item.status === status) && (platform === "all" || item.platform === platform) && (!from || date >= from) && (!to || date <= to)
  }).sort((a, b) => { const left = sort.column === "appliedAt" ? a.appliedAt.getTime() : a[sort.column].toLowerCase(); const right = sort.column === "appliedAt" ? b.appliedAt.getTime() : b[sort.column].toLowerCase(); const result = left < right ? -1 : left > right ? 1 : 0; return sort.direction === "asc" ? result : -result }), [applications, from, platform, query, sort, status, to])
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = rows.slice((safePage - 1) * pageSize, safePage * pageSize)
  const update = <T,>(setter: (value: T) => void, value: T) => { setter(value); setPage(1) }
  const toggleSort = (column: SortColumn) => { setSort((current) => ({ column, direction: current.column === column && current.direction === "asc" ? "desc" : "asc" })); setPage(1) }
  const clear = () => { setQuery(""); setStatus("all"); setPlatform("all"); setFrom(""); setTo(""); setSort({ column: "appliedAt", direction: "desc" }); setPage(1) }
  const isFiltered = Boolean(query || status !== "all" || platform !== "all" || from || to)
  return { query, status, platform, from, to, sort, page: safePage, totalPages, total: rows.length, paginated, platforms, isFiltered, setQuery: (value: string) => update(setQuery, value), setStatus: (value: string | null) => update(setStatus, value ?? "all"), setPlatform: (value: string | null) => update(setPlatform, value ?? "all"), setFrom: (value: string) => update(setFrom, value), setTo: (value: string) => update(setTo, value), setPage, toggleSort, clear }
}
