import type { Application } from "@prisma/client"

import { prisma } from "@server/db/client"
import {
  daysUntil,
  formatRelativeDay,
  formatRelativeTime,
  isUpcoming,
  urgencyFor,
  type Urgency,
} from "@shared/reminders"
import { statusAccent } from "@shared/status-styles"

/**
 * Everything the dashboard renders, derived from the user's real applications.
 *
 * This module replaces lib/mock-data.ts, which hardcoded Vercel/Linear/Notion
 * rows and a flat "24 applications" so the signed-in dashboard showed demo
 * content regardless of what had actually been imported.
 */

export type DashboardStat = {
  label: string
  value: string
  change: string
  description: string
  tone: "blue" | "violet" | "emerald" | "rose"
}

export type DeadlineItem = {
  id: string
  company: string
  role: string
  title: string
  label: string
  urgency: Urgency
  accent: string
  initial: string
}

export type InterviewItem = {
  id: string
  company: string
  title: string
  label: string
  stage: string
  accent: string
}

export type ActivityItem = {
  id: string
  title: string
  detail: string
  time: string
  icon: "calendar" | "spark" | "send"
}

export type RecentApplication = {
  id: string
  company: string
  role: string
  platform: string
  status: string
  appliedDate: string
  initial: string
  accent: string
}

export type PlatformSlice = { name: string; value: number; color: string }

export type DashboardData = {
  firstName: string
  totalApplications: number
  stats: DashboardStat[]
  volume: { values: number[]; labels: string[]; total: number; growth: number }
  platforms: PlatformSlice[]
  platformGradient: string
  deadlines: DeadlineItem[]
  interviews: InterviewItem[]
  activity: ActivityItem[]
  recent: RecentApplication[]
}

const WEEKS_ON_CHART = 12
const MILLISECONDS_PER_WEEK = 7 * 24 * 60 * 60 * 1000

/** Stages that mean the application is still live. */
const ACTIVE_STAGES = new Set(["Recruiter Outreach", "Applied", "Resume Viewed", "OA", "Interview", "HR Round", "Manager Round"])
const INTERVIEW_STAGES = new Set(["Interview", "HR Round", "Manager Round"])

const PLATFORM_COLORS = ["bg-[#4514f8]", "bg-[#c50eff]", "bg-[#00d084]", "bg-[#ffb547]", "bg-[#2f80ed]", "bg-[#6e7386]"]
const PLATFORM_HEX = ["#4514f8", "#c50eff", "#00d084", "#ffb547", "#2f80ed", "#6e7386"]

function initial(company: string): string {
  return company.trim().charAt(0).toUpperCase() || "?"
}

function percentChange(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? "0%" : "+100%"
  const change = ((current - previous) / previous) * 100
  const rounded = Math.round(change * 10) / 10
  return `${rounded >= 0 ? "+" : ""}${rounded}%`
}

/** What the user needs to do about an application at this stage. */
function deadlineTitle(status: string): string {
  if (status === "OA") return "Complete online assessment"
  if (INTERVIEW_STAGES.has(status)) return "Interview scheduled"
  if (status === "Offer") return "Respond to offer"
  return "Application deadline"
}

function activityFor(application: Application): ActivityItem {
  const status = application.status

  const icon: ActivityItem["icon"] = INTERVIEW_STAGES.has(status)
    ? "calendar"
    : status === "Applied"
      ? "send"
      : "spark"

  const title = status === "Applied" ? "Application submitted" : `Moved to ${status}`

  return {
    id: application.id,
    title,
    detail: `${application.company} · ${application.role}`,
    time: formatRelativeTime(application.updatedAt),
    icon,
  }
}

/** Applications submitted per week for the last 12 weeks, oldest first. */
function weeklyVolume(applications: Application[], now: Date) {
  const values = new Array<number>(WEEKS_ON_CHART).fill(0)
  const labels = new Array<string>(WEEKS_ON_CHART).fill("")
  const formatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" })

  for (let index = 0; index < WEEKS_ON_CHART; index += 1) {
    const weeksAgo = WEEKS_ON_CHART - 1 - index
    labels[index] = formatter.format(new Date(now.getTime() - weeksAgo * MILLISECONDS_PER_WEEK))
  }

  for (const application of applications) {
    const weeksAgo = Math.floor((now.getTime() - application.appliedAt.getTime()) / MILLISECONDS_PER_WEEK)
    if (weeksAgo >= 0 && weeksAgo < WEEKS_ON_CHART) {
      values[WEEKS_ON_CHART - 1 - weeksAgo] += 1
    }
  }

  const total = values.reduce((sum, value) => sum + value, 0)
  const recentHalf = values.slice(WEEKS_ON_CHART / 2).reduce((sum, value) => sum + value, 0)
  const earlierHalf = values.slice(0, WEEKS_ON_CHART / 2).reduce((sum, value) => sum + value, 0)
  const growth = earlierHalf === 0 ? (recentHalf > 0 ? 100 : 0) : Math.round(((recentHalf - earlierHalf) / earlierHalf) * 100)

  return { values, labels, total, growth }
}

function platformBreakdown(applications: Application[]): { platforms: PlatformSlice[]; gradient: string } {
  if (!applications.length) {
    return { platforms: [], gradient: "conic-gradient(#6e7386 0 100%)" }
  }

  const counts = new Map<string, number>()
  for (const application of applications) {
    counts.set(application.platform, (counts.get(application.platform) ?? 0) + 1)
  }

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
  // Anything past the fifth platform is folded into "Other" so the legend and
  // the donut stay readable.
  const top = sorted.slice(0, 5)
  const rest = sorted.slice(5).reduce((sum, [, count]) => sum + count, 0)
  const slices = rest > 0 ? [...top, ["Other", rest] as [string, number]] : top

  const platforms = slices.map(([name, count], index) => ({
    name,
    value: Math.round((count / applications.length) * 100),
    color: PLATFORM_COLORS[index % PLATFORM_COLORS.length],
  }))

  let cursor = 0
  const stops = slices.map(([, count], index) => {
    const start = cursor
    cursor += (count / applications.length) * 100
    const end = index === slices.length - 1 ? 100 : cursor
    return `${PLATFORM_HEX[index % PLATFORM_HEX.length]} ${start.toFixed(2)}% ${end.toFixed(2)}%`
  })

  return { platforms, gradient: `conic-gradient(${stops.join(", ")})` }
}

function buildStats(applications: Application[], now: Date): DashboardStat[] {
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

  const inWindow = (from: Date, to: Date, predicate: (application: Application) => boolean) =>
    applications.filter((a) => a.appliedAt >= from && a.appliedAt < to && predicate(a)).length

  const any = () => true
  const isInterview = (a: Application) => INTERVIEW_STAGES.has(a.status)
  const isOffer = (a: Application) => a.status === "Offer"
  const isRejected = (a: Application) => a.status === "Rejected"

  const build = (
    label: string,
    description: string,
    tone: DashboardStat["tone"],
    predicate: (application: Application) => boolean,
  ): DashboardStat => ({
    label,
    value: String(applications.filter(predicate).length),
    change: percentChange(inWindow(thirtyDaysAgo, now, predicate), inWindow(sixtyDaysAgo, thirtyDaysAgo, predicate)),
    description,
    tone,
  })

  return [
    build("Total applications", "vs. previous 30 days", "blue", any),
    build("Interviews", "vs. previous 30 days", "violet", isInterview),
    build("Offers", "vs. previous 30 days", "emerald", isOffer),
    build("Rejections", "vs. previous 30 days", "rose", isRejected),
  ]
}

function buildDeadlines(applications: Application[], now: Date): DeadlineItem[] {
  return applications
    .filter((a) => a.deadline && ACTIVE_STAGES.has(a.status) && isUpcoming(a.deadline, now))
    .sort((a, b) => (a.deadline as Date).getTime() - (b.deadline as Date).getTime())
    .slice(0, 5)
    .map((a) => {
      const deadline = a.deadline as Date
      return {
        id: a.id,
        company: a.company,
        role: a.role,
        title: deadlineTitle(a.status),
        label: formatRelativeDay(deadline, now),
        urgency: urgencyFor(deadline, now),
        accent: statusAccent(a.status),
        initial: initial(a.company),
      }
    })
}

function buildInterviews(applications: Application[], now: Date): InterviewItem[] {
  return applications
    .filter((a) => a.interviewAt && isUpcoming(a.interviewAt, now))
    .sort((a, b) => (a.interviewAt as Date).getTime() - (b.interviewAt as Date).getTime())
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      company: a.company,
      title: a.role,
      label: formatRelativeDay(a.interviewAt as Date, now),
      stage: a.status,
      accent: statusAccent(a.status),
    }))
}

export async function getDashboardData(userId: string, name?: string | null): Promise<DashboardData> {
  const now = new Date()

  const applications = await prisma.application.findMany({
    where: { userId },
    orderBy: { appliedAt: "desc" },
  })

  const { platforms, gradient } = platformBreakdown(applications)

  const recent: RecentApplication[] = applications.slice(0, 12).map((a) => ({
    id: a.id,
    company: a.company,
    role: a.role,
    platform: a.platform,
    status: a.status,
    appliedDate: new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(a.appliedAt),
    initial: initial(a.company),
    accent: statusAccent(a.status),
  }))

  const activity = [...applications]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5)
    .map(activityFor)

  return {
    firstName: name?.trim().split(/\s+/)[0] ?? "there",
    totalApplications: applications.length,
    stats: buildStats(applications, now),
    volume: weeklyVolume(applications, now),
    platforms,
    platformGradient: gradient,
    deadlines: buildDeadlines(applications, now),
    interviews: buildInterviews(applications, now),
    activity,
    recent,
  }
}

/**
 * How many things need attention today: deadlines due or overdue on live
 * applications, plus interviews happening today or tomorrow.
 *
 * Drives the header indicator, which previously showed a permanent unread dot
 * that meant nothing.
 */
export async function getAttentionCount(userId: string): Promise<number> {
  const now = new Date()
  const endOfTomorrow = new Date(now)
  endOfTomorrow.setDate(endOfTomorrow.getDate() + 1)
  endOfTomorrow.setHours(23, 59, 59, 999)

  const applications = await prisma.application.findMany({
    where: {
      userId,
      OR: [{ deadline: { not: null } }, { interviewAt: { not: null } }],
    },
    select: { status: true, deadline: true, interviewAt: true },
  })

  return applications.filter((application) => {
    if (!ACTIVE_STAGES.has(application.status)) return false

    const deadlineDue = application.deadline ? daysUntil(application.deadline, now) <= 0 : false
    const interviewSoon = application.interviewAt
      ? daysUntil(application.interviewAt, now) >= 0 && daysUntil(application.interviewAt, now) <= 1
      : false

    return deadlineDue || interviewSoon
  }).length
}

/** Exported for tests; not used by the page directly. */
export const __internals = { weeklyVolume, platformBreakdown, buildStats, buildDeadlines, buildInterviews, percentChange, daysUntil }
