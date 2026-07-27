import type { Application } from "@prisma/client"

import { prisma } from "@server/db/client"

/**
 * Finds applications that were never really parsed.
 *
 * The first version of the parser accepted whatever the heuristics produced,
 * so a mailbox scan wrote a row for every message it looked at — LinkedIn
 * connection invites, "you shared some Google Account data", newsletters — all
 * saved as "Unknown / Unknown". The parser rejects these now, but the rows it
 * already wrote are still there, and 100 of them bury the real ones.
 */

const PLACEHOLDERS = ["unknown", "n/a", "na", "none", "null", "undefined", "tbd", "-", "email"]

export type JunkReason = "placeholder-company" | "placeholder-role" | "both"

export type JunkApplication = {
  id: string
  company: string
  role: string
  status: string
  appliedAt: Date
  reason: JunkReason
  sourceSubject: string | null
}

function isPlaceholder(value: string): boolean {
  return PLACEHOLDERS.includes(value.trim().toLowerCase())
}

/** Pulls the original email subject back out of the notes field. */
function sourceSubject(notes: string | null): string | null {
  const match = notes?.match(/Source email:\s*(.+?)(?:\s*\|\s*|$)/)
  return match?.[1]?.trim() ?? null
}

function classify(application: Application): JunkReason | null {
  const badCompany = isPlaceholder(application.company)
  const badRole = isPlaceholder(application.role)

  if (badCompany && badRole) return "both"
  if (badCompany) return "placeholder-company"
  if (badRole) return "placeholder-role"
  return null
}

export async function findJunkApplications(userId: string): Promise<JunkApplication[]> {
  const applications = await prisma.application.findMany({
    where: { userId },
    orderBy: { appliedAt: "desc" },
  })

  return applications
    .map((application) => ({ application, reason: classify(application) }))
    .filter((entry): entry is { application: Application; reason: JunkReason } => entry.reason !== null)
    .map(({ application, reason }) => ({
      id: application.id,
      company: application.company,
      role: application.role,
      status: application.status,
      appliedAt: application.appliedAt,
      reason,
      sourceSubject: sourceSubject(application.notes),
    }))
}

/**
 * Deletes the given applications, scoped to the owner.
 *
 * Ids are re-checked against the junk set so a stale page cannot be used to
 * delete a real application.
 */
export async function deleteJunkApplications(userId: string, ids: string[]): Promise<number> {
  if (!ids.length) return 0

  const junkIds = new Set((await findJunkApplications(userId)).map((entry) => entry.id))
  const safeIds = ids.filter((id) => junkIds.has(id))
  if (!safeIds.length) return 0

  const result = await prisma.application.deleteMany({
    where: { userId, id: { in: safeIds } },
  })

  return result.count
}
