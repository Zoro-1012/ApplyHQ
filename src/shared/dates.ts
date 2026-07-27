/**
 * Date helpers for the import pipeline.
 *
 * Everything here returns a `YYYY-MM-DD` string or `undefined`. Nothing else in
 * the pipeline should build dates by hand, because an unparseable value that
 * reaches `new Date(...)` becomes an Invalid Date and takes the whole import
 * down when Prisma tries to persist it.
 */

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

const MONTH_NAME = "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?"

/** Dates further than this from today are almost certainly a parsing mistake. */
const MAX_YEARS_AWAY = 5

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

/**
 * Builds `YYYY-MM-DD`, rejecting impossible calendar dates such as Feb 30 by
 * round-tripping through `Date` and checking the parts survived.
 */
export function toIsoDate(year: number, month: number, day: number): string | undefined {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return undefined
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined

  const candidate = new Date(Date.UTC(year, month - 1, day))
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return undefined
  }

  return `${year}-${pad(month)}-${pad(day)}`
}

/** True when `value` is a real `YYYY-MM-DD` calendar date. */
export function isValidIsoDate(value: unknown): boolean {
  if (typeof value !== "string") return false
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return false
  return toIsoDate(Number(match[1]), Number(match[2]), Number(match[3])) !== undefined
}

/**
 * Guards against a model returning a date that is decades off, which would
 * otherwise show up as a nonsense deadline on the dashboard.
 */
function isPlausible(iso: string, reference = new Date()): boolean {
  const year = Number(iso.slice(0, 4))
  const currentYear = reference.getUTCFullYear()
  return Math.abs(year - currentYear) <= MAX_YEARS_AWAY
}

function monthFromName(name: string): number | undefined {
  return MONTHS[name.slice(0, 3).toLowerCase()]
}

type DateMatch = { iso: string; index: number }

/**
 * Every date-like pattern we recognise, each mapping its capture groups to a
 * `YYYY-MM-DD` string.
 */
const PATTERNS: Array<{ regex: RegExp; build: (m: RegExpMatchArray) => string | undefined }> = [
  // 2026-07-14
  {
    regex: /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g,
    build: (m) => toIsoDate(Number(m[1]), Number(m[2]), Number(m[3])),
  },
  // 2026/07/14
  {
    regex: /\b(\d{4})\/(\d{1,2})\/(\d{1,2})\b/g,
    build: (m) => toIsoDate(Number(m[1]), Number(m[2]), Number(m[3])),
  },
  // July 14, 2026  |  Jul 14 2026  |  July 14th, 2026
  {
    regex: new RegExp(`\\b(${MONTH_NAME})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi"),
    build: (m) => {
      const month = monthFromName(m[1])
      return month ? toIsoDate(Number(m[3]), month, Number(m[2])) : undefined
    },
  },
  // 14 July 2026  |  14th of July, 2026
  {
    regex: new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_NAME}),?\\s+(\\d{4})\\b`, "gi"),
    build: (m) => {
      const month = monthFromName(m[2])
      return month ? toIsoDate(Number(m[3]), month, Number(m[1])) : undefined
    },
  },
  // 14/07/2026 or 07/14/2026 — day-first when the first number cannot be a month
  {
    regex: /\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/g,
    build: (m) => {
      const first = Number(m[1])
      const second = Number(m[2])
      const year = Number(m[3])
      if (first > 12 && second <= 12) return toIsoDate(year, second, first)
      if (second > 12 && first <= 12) return toIsoDate(year, first, second)
      // Genuinely ambiguous (e.g. 05/06/2026). Prefer day-first, the more
      // common convention outside the US and the one Indian job portals use.
      return toIsoDate(year, second, first)
    },
  },
]

/** Every plausible date in `text`, in the order it appears. */
export function findDates(text: string): DateMatch[] {
  const found: DateMatch[] = []

  for (const { regex, build } of PATTERNS) {
    const pattern = new RegExp(regex.source, regex.flags)
    let match: RegExpExecArray | null
    while ((match = pattern.exec(text)) !== null) {
      const iso = build(match)
      if (iso && isPlausible(iso)) {
        found.push({ iso, index: match.index })
      }
    }
  }

  return found.sort((a, b) => a.index - b.index)
}

/** The first plausible date in `text`, if any. */
export function findFirstDate(text: string): string | undefined {
  return findDates(text)[0]?.iso
}

/**
 * Finds a date that belongs to a specific concept.
 *
 * Looks for any of `keywords`, then takes the nearest date within `window`
 * characters after it. This is what keeps an interview date from being
 * mistaken for a deadline: previously all three date fields ran the same
 * "first date in the email" search and therefore always agreed.
 */
export function findLabelledDate(text: string, keywords: string[], window = 140): string | undefined {
  const dates = findDates(text)
  if (!dates.length) return undefined

  const lowered = text.toLowerCase()

  for (const keyword of keywords) {
    let from = 0
    for (;;) {
      const at = lowered.indexOf(keyword, from)
      if (at === -1) break

      const match = dates.find((date) => date.index >= at && date.index - at <= window)
      if (match) return match.iso

      from = at + keyword.length
    }
  }

  return undefined
}

/**
 * Coerces an untrusted value (model output, API payload, user edit) into
 * `YYYY-MM-DD`, or `undefined` when it cannot be trusted.
 */
export function normalizeToIsoDate(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined

  const trimmed = value.trim()
  if (!trimmed) return undefined

  if (isValidIsoDate(trimmed)) {
    return isPlausible(trimmed) ? trimmed : undefined
  }

  // Handles full ISO timestamps such as 2026-07-14T09:00:00Z.
  const isoPrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/)
  if (isoPrefix && isValidIsoDate(isoPrefix[1]) && isPlausible(isoPrefix[1])) {
    return isoPrefix[1]
  }

  return findFirstDate(trimmed)
}

/**
 * Reads the `Date:` header of an email into `YYYY-MM-DD`.
 * RFC 2822 formats are handled by `Date` itself; anything it rejects falls
 * back to pattern matching.
 */
export function emailDateToIso(value: string | undefined): string | undefined {
  if (!value) return undefined

  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) {
    const iso = toIsoDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate())
    if (iso && isPlausible(iso)) return iso
  }

  return normalizeToIsoDate(value)
}

/**
 * Converts `YYYY-MM-DD` into a `Date` fixed at midday UTC.
 *
 * Midday keeps the calendar day stable either side of UTC once the value is
 * rendered in a local timezone. Returns `null` for anything invalid so callers
 * never hand an Invalid Date to Prisma.
 */
export function isoDateToDate(value: unknown): Date | null {
  const iso = normalizeToIsoDate(value)
  if (!iso) return null

  const date = new Date(`${iso}T12:00:00.000Z`)
  return Number.isNaN(date.getTime()) ? null : date
}
