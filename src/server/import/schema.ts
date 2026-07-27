/**
 * Validation for anything crossing into the import pipeline from the client.
 *
 * The import route previously checked only that `applications` was an array
 * and handed the contents straight to Prisma, so a malformed date string took
 * the endpoint down with an Invalid Date and any string at all could be
 * written into a row.
 *
 * Optional fields coerce rather than reject. The client can hand back a value
 * the user edited by hand, and the same normalisation the parser uses already
 * knows how to map anything sensible onto the app's enums.
 */

import { z } from "zod"

import { normalizeToIsoDate } from "@shared/dates"
import { toApplicationPlatform, toApplicationStatus } from "./normalize"

const asString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined

/**
 * Accepts anything date-like and keeps `YYYY-MM-DD`, or drops it.
 *
 * The trailing `.optional()` matters: Zod 4 treats an object key whose output
 * can be undefined as required unless the field itself is marked optional.
 */
const looseDate = z
  .unknown()
  .transform((value) => normalizeToIsoDate(value))
  .optional()

/** Trims, caps length, and turns blanks into undefined. */
const trimmed = (max: number) =>
  z
    .unknown()
    .transform((value) => asString(value)?.trim().slice(0, max) || undefined)
    .optional()

/** Same as `trimmed`, but always produces a string. */
const trimmedOrEmpty = (max: number) =>
  z.unknown().transform((value) => asString(value)?.trim().slice(0, max) ?? "")

const requiredText = (max: number, label: string) =>
  z
    .string({ message: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max)

export const parsedApplicationSchema = z.object({
  company: requiredText(120, "Company"),
  role: requiredText(160, "Role"),
  platform: z.unknown().transform((value) => toApplicationPlatform(asString(value))),
  status: z.unknown().transform((value) => toApplicationStatus(asString(value))),
  location: trimmed(200),
  salary: trimmed(120),
  appliedDate: looseDate,
  interviewDate: looseDate,
  deadline: looseDate,
  jobUrl: trimmed(2_000),
  notes: trimmed(2_000),
  recruiterEmail: trimmed(320),
  recruiterName: trimmed(200),
  confidenceScore: z.unknown().transform((value) => {
    const score = Number(value)
    return Number.isFinite(score) ? Math.min(1, Math.max(0, score)) : 0
  }),
  originalEmailId: trimmedOrEmpty(200),
  emailSubject: trimmedOrEmpty(500),
  threadId: trimmed(200),
  source: z.unknown().transform((value) => (asString(value) === "Outlook" ? "Outlook" : "Gmail")),
})

export const importRequestSchema = z.object({
  // A cap so a single request cannot try to write an unbounded number of rows.
  applications: z.array(parsedApplicationSchema).min(1, "No applications supplied").max(500),
})

export type ImportRequest = z.infer<typeof importRequestSchema>
