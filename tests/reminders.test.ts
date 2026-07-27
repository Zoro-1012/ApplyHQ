import {
  daysUntil,
  formatRelativeDay,
  formatRelativeTime,
  isUpcoming,
  urgencyFor,
} from "../src/shared/reminders"
import { check, suite } from "./harness"

const now = new Date("2026-07-27T09:00:00")
const day = (offset: number) => {
  const date = new Date(now)
  date.setDate(date.getDate() + offset)
  date.setHours(12, 0, 0, 0)
  return date
}

suite("calendar day maths", () => {
  // Deliberately calendar days rather than elapsed hours, so "tomorrow" means
  // the next date regardless of the time.
  check("today", daysUntil(day(0), now), 0)
  check("tomorrow", daysUntil(day(1), now), 1)
  check("yesterday", daysUntil(day(-1), now), -1)
  check("late tonight is still today", daysUntil(new Date("2026-07-27T23:30:00"), now), 0)
  check("just after midnight is tomorrow", daysUntil(new Date("2026-07-28T00:30:00"), now), 1)
})

suite("urgency bands", () => {
  check("overdue", urgencyFor(day(-3), now), "overdue")
  check("today", urgencyFor(day(0), now), "today")
  check("tomorrow", urgencyFor(day(1), now), "tomorrow")
  check("soon", urgencyFor(day(5), now), "soon")
  check("upcoming", urgencyFor(day(30), now), "upcoming")
  check("today counts as upcoming", isUpcoming(day(0), now), true)
  check("past does not", isUpcoming(day(-1), now), false)
})

suite("labels", () => {
  check("today", formatRelativeDay(day(0), now), "Today")
  check("tomorrow", formatRelativeDay(day(1), now), "Tomorrow")
  check("within a week", formatRelativeDay(day(4), now), "In 4 days")
  check("beyond a week", formatRelativeDay(day(40), now), "Sep 5")
  check("yesterday", formatRelativeDay(day(-1), now), "Yesterday")
  check("minutes", formatRelativeTime(new Date("2026-07-27T08:30:00"), now), "30 min ago")
  check("hours", formatRelativeTime(new Date("2026-07-27T06:00:00"), now), "3 hours ago")
})
