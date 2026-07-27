import { prisma } from "@/lib/prisma"
import { fetchGmailMessages } from "@/lib/integrations/gmail/service"
import type { GmailAccountTokens } from "@/lib/integrations/gmail/types"
import { parseWithGemini } from "./ai/gemini"
import { IMPORT_STATUS, PARSER_CONCURRENCY } from "./constants"
import { isoDateToDate } from "./dates"
import type { EmailMessage, ImportResult, ParsedApplication } from "./types"

/**
 * Runs `worker` over `items` at most `limit` at a time.
 *
 * A hundred emails used to fan out into up to two hundred simultaneous Gemini
 * calls, which reliably drew rate limits on a free key.
 */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let cursor = 0

  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const index = cursor++
      if (index >= items.length) return
      results[index] = await worker(items[index])
    }
  })

  await Promise.all(runners)
  return results
}

export class ImportService {
  async getImportPreview(userId: string): Promise<ImportResult> {
    const account = await prisma.account.findFirst({
      where: { userId, provider: "google" },
      select: { access_token: true, refresh_token: true, expires_at: true, scope: true },
    })

    if (!account) {
      return { status: IMPORT_STATUS.notConnected, applications: [], emails: [] }
    }

    if (!account.access_token && !account.refresh_token) {
      return { status: IMPORT_STATUS.permissionRequired, applications: [], emails: [], message: "Your Google account has no reusable access token. Sign in with Google again." }
    }

    if (!account.scope?.includes("gmail.readonly")) {
      return { status: IMPORT_STATUS.permissionRequired, applications: [], emails: [], message: "Gmail read permission has not been granted. Sign in with Google again and approve Gmail access." }
    }

    try {
      const parsed = await this.fetchAndParseApplications({
        accessToken: account.access_token ?? "",
        refreshToken: account.refresh_token,
        expiresAt: account.expires_at ? account.expires_at * 1_000 : null,
      })

      // Hide anything already imported so the preview only ever offers new work.
      const applications = await this.withoutDuplicates(userId, parsed)

      return { status: IMPORT_STATUS.connected, applications, emails: [] }
    } catch (error) {
      console.error("Gmail import failed", error)
      return { status: IMPORT_STATUS.error, applications: [], emails: [], message: "Gmail could not be read. Reconnect Google and confirm Gmail read access, then try again." }
    }
  }

  /**
   * Persists parsed applications, skipping any email already imported.
   *
   * Returns the number actually written, which can be lower than the number
   * passed in when duplicates are dropped.
   */
  async importApplications(userId: string, applications: ParsedApplication[]): Promise<number> {
    if (!applications.length) {
      return 0
    }

    const candidates = await this.withoutDuplicates(userId, applications)
    if (!candidates.length) {
      return 0
    }

    const result = await prisma.application.createMany({
      data: candidates.map((application) => ({
        userId,
        company: application.company,
        role: application.role,
        platform: application.platform,
        status: application.status,
        // isoDateToDate returns null rather than an Invalid Date, so a bad value
        // from the model can no longer fail the whole createMany.
        appliedAt: isoDateToDate(application.appliedDate) ?? new Date(),
        deadline: isoDateToDate(application.deadline),
        interviewAt: isoDateToDate(application.interviewDate),
        location: application.location ?? null,
        salary: application.salary ?? null,
        jobUrl: application.jobUrl ?? null,
        resumeVersion: null,
        notes: this.buildNotes(application),
        sourceEmailId: application.originalEmailId || null,
        sourceProvider: application.source.toLowerCase(),
      })),
    })

    return result.count
  }

  /**
   * Drops applications whose source email is already in the database, and
   * collapses repeats within the batch itself.
   *
   * Re-running an import used to insert every row again, so a mailbox scanned
   * twice produced two of everything.
   */
  private async withoutDuplicates(
    userId: string,
    applications: ParsedApplication[],
  ): Promise<ParsedApplication[]> {
    const emailIds = applications.map((application) => application.originalEmailId).filter(Boolean)

    const existing = emailIds.length
      ? await prisma.application.findMany({
          where: { userId, sourceEmailId: { in: emailIds } },
          select: { sourceEmailId: true },
        })
      : []

    const seen = new Set(existing.map((row) => row.sourceEmailId).filter((id): id is string => Boolean(id)))

    return applications.filter((application) => {
      const id = application.originalEmailId
      // Anything without a source id is treated as unique; it cannot be
      // matched against a previous import either way.
      if (!id) return true
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
  }

  private async fetchAndParseApplications(tokens: GmailAccountTokens): Promise<ParsedApplication[]> {
    const messages = await fetchGmailMessages(tokens)
    const emails: EmailMessage[] = messages.map((message) => ({
      id: message.id,
      threadId: message.threadId,
      provider: "gmail",
      subject: message.subject,
      from: message.sender,
      date: message.date,
      snippet: message.snippet,
      body: message.body,
    }))

    const parsed = await mapWithConcurrency(emails, PARSER_CONCURRENCY, (email) => parseWithGemini(email))
    return parsed.filter((item): item is ParsedApplication => Boolean(item))
  }

  private buildNotes(application: ParsedApplication) {
    const lines: string[] = []
    if (application.notes) lines.push(application.notes)
    lines.push(`Imported from ${application.source}`)
    lines.push(`Source email: ${application.emailSubject}`)
    if (application.interviewDate) lines.push(`Interview date: ${application.interviewDate}`)
    if (application.deadline) lines.push(`Deadline: ${application.deadline}`)
    return lines.join(" | ")
  }
}

export const importService = new ImportService()
