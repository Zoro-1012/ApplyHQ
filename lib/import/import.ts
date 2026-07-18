import { prisma } from "@/lib/prisma"
import { fetchGmailEmails } from "./gmail"
import type { EmailMessage, ParsedApplication } from "./types"

// Keep both `applications` and legacy `emails` fields for backward compatibility
export type GmailImportResult =
  | { status: "connected"; applications: ParsedApplication[]; emails: EmailMessage[] }
  | { status: "not-connected"; applications: []; emails: [] }
  | { status: "permission-required"; applications: []; emails: []; message: string }
  | { status: "error"; applications: []; emails: []; message: string }

export async function getGmailEmailsForUser(userId: string): Promise<GmailImportResult> {
  const account = await prisma.account.findFirst({
    where: { userId, provider: "google" },
    select: { access_token: true, refresh_token: true, expires_at: true, scope: true },
  })

  if (!account) return { status: "not-connected", applications: [], emails: [] }
  if (!account.access_token && !account.refresh_token) {
    return { status: "permission-required", applications: [], emails: [], message: "Your Google account has no reusable access token. Sign in with Google again." }
  }
  if (!account.scope?.includes("gmail.readonly")) {
    return { status: "permission-required", applications: [], emails: [], message: "Gmail read permission has not been granted. Sign in with Google again and approve Gmail access." }
  }

  try {
    const applications = await fetchGmailEmails({
      accessToken: account.access_token ?? "",
      refreshToken: account.refresh_token,
      expiresAt: account.expires_at ? account.expires_at * 1_000 : null,
    })
    // legacy `emails` kept for compatibility (empty because raw emails are discarded)
    return { status: "connected", applications, emails: [] }
  } catch (error) {
    console.error("Gmail import failed", error)
    return { status: "error", applications: [], emails: [], message: "Gmail could not be read. Reconnect Google and confirm Gmail read access, then try again." }
  }
}

export async function importParsedApplications(userId: string, applications: ParsedApplication[]): Promise<number> {
  if (!applications.length) {
    return 0
  }

  await prisma.application.createMany({
    data: applications.map((application) => ({
      userId,
      company: application.company,
      role: application.role,
      platform: application.platform,
      status: application.status,
      appliedAt: application.appliedDate ? new Date(`${application.appliedDate}T12:00:00`) : new Date(),
      deadline: application.deadline ? new Date(`${application.deadline}T12:00:00`) : null,
      location: application.location ?? null,
      salary: application.salary ?? null,
      jobUrl: application.jobUrl ?? null,
      resumeVersion: null,
      notes: buildNotes(application),
    })),
  })

  return applications.length
}

function buildNotes(application: ParsedApplication) {
  const lines: string[] = []

  if (application.notes) {
    lines.push(application.notes)
  }

  lines.push(`Imported from ${application.source}`)
  lines.push(`Source email: ${application.emailSubject}`)

  if (application.interviewDate) {
    lines.push(`Interview date: ${application.interviewDate}`)
  }

  if (application.deadline) {
    lines.push(`Deadline: ${application.deadline}`)
  }

  return lines.join(" | ")
}
