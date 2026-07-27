/**
 * Deadline and reminder helpers.
 *
 * Pure date maths, kept apart from the Prisma queries so the urgency rules can
 * be reasoned about and tested on their own. Everything works in calendar days
 * rather than elapsed hours, so "tomorrow" means the next date on the
 * calendar regardless of the time of day.
 */

export type Urgency = "overdue" | "today" | "tomorrow" | "soon" | "upcoming"

/** How many days ahead still counts as "soon". */
export const SOON_WINDOW_DAYS = 7

export function startOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

/**
 * Whole calendar days from `from` to `to`.
 * Negative when `to` is in the past. Today is 0, tomorrow is 1.
 */
export function daysUntil(to: Date, from: Date = new Date()): number {
  const millisecondsPerDay = 24 * 60 * 60 * 1000
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / millisecondsPerDay)
}

export function urgencyFor(target: Date, now: Date = new Date()): Urgency {
  const days = daysUntil(target, now)
  if (days < 0) return "overdue"
  if (days === 0) return "today"
  if (days === 1) return "tomorrow"
  if (days <= SOON_WINDOW_DAYS) return "soon"
  return "upcoming"
}

/** True while a date is worth surfacing as a reminder. */
export function isUpcoming(target: Date, now: Date = new Date()): boolean {
  return daysUntil(target, now) >= 0
}

/**
 * A short human label: "Overdue", "Today", "Tomorrow", "In 4 days", or a date.
 */
export function formatRelativeDay(target: Date, now: Date = new Date()): string {
  const days = daysUntil(target, now)

  if (days < -1) return `${Math.abs(days)} days ago`
  if (days === -1) return "Yesterday"
  if (days === 0) return "Today"
  if (days === 1) return "Tomorrow"
  if (days <= SOON_WINDOW_DAYS) return `In ${days} days`

  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(target)
}

/** "2 hours ago", "Yesterday", "Jul 12" — for the activity feed. */
export function formatRelativeTime(target: Date, now: Date = new Date()): string {
  const minutes = Math.round((now.getTime() - target.getTime()) / 60_000)

  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24 && daysUntil(target, now) === 0) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`
  }

  const days = -daysUntil(target, now)
  if (days === 1) return "Yesterday"
  if (days < 7) return `${days} days ago`

  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(target)
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date)
}

/** Tailwind accent per urgency, so overdue work reads as urgent at a glance. */
export const URGENCY_ACCENT: Record<Urgency, string> = {
  overdue: "bg-[#ff5a6a]",
  today: "bg-[#ffb547]",
  tomorrow: "bg-[#c50eff]",
  soon: "bg-[#4514f8]",
  upcoming: "bg-[#6e7386]",
}

export const URGENCY_TEXT: Record<Urgency, string> = {
  overdue: "text-[#ff5a6a]",
  today: "text-[#ffb547]",
  tomorrow: "text-[#e099ff]",
  soon: "text-white",
  upcoming: "text-[#9fa5b5]",
}
