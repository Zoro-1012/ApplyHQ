import { prisma } from "@server/db/client"
import { fetchGmailMessages } from "@server/integrations/gmail/service"
import type { GmailEmail } from "@server/integrations/gmail/types"
import { fetchOutlookMessages } from "@server/integrations/outlook/service"
import type { OutlookEmail } from "@server/integrations/outlook/types"
import { parseWithGemini } from "./ai/gemini"
import { IMPORT_STATUS, PARSER_CONCURRENCY } from "./constants"
import { isoDateToDate } from "@shared/dates"
import type {
  CombinedImportPreview,
  EmailMessage,
  ImportProvider,
  ImportStatus,
  ParsedApplication,
  ProviderPreview,
} from "@shared/import-types"

/** Both providers expose the same message shape, so one mapper covers them. */
function toEmailMessage(message: GmailEmail | OutlookEmail, provider: ImportProvider): EmailMessage {
  return {
    id: message.id,
    threadId: message.threadId,
    provider,
    subject: message.subject,
    from: message.sender,
    date: message.date,
    snippet: message.snippet,
    body: message.body,
  }
}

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
  /**
   * Previews both mailboxes.
   *
   * Each provider reports its own status so a working Gmail connection is
   * never hidden by a missing Outlook one, and the parsed results are merged
   * into a single list for the UI.
   */
  async getImportPreview(userId: string): Promise<CombinedImportPreview> {
    const [gmail, outlook] = await Promise.all([
      this.getGmailPreview(userId),
      this.getOutlookPreview(userId),
    ])

    const providers = [gmail, outlook]
    const applications = [...gmail.applications, ...outlook.applications]

    // One connected mailbox is enough for the page to be useful.
    const status: ImportStatus = providers.some((p) => p.status === IMPORT_STATUS.connected)
      ? IMPORT_STATUS.connected
      : (providers.find((p) => p.status === IMPORT_STATUS.error)?.status ??
        providers.find((p) => p.status === IMPORT_STATUS.permissionRequired)?.status ??
        IMPORT_STATUS.notConnected)

    return { status, providers, applications }
  }

  private async getGmailPreview(userId: string): Promise<ProviderPreview> {
    const base = { provider: "gmail" as const, label: "Gmail" as const, applications: [], emails: [] }

    const account = await prisma.account.findFirst({
      where: { userId, provider: "google" },
      select: { access_token: true, refresh_token: true, expires_at: true, scope: true },
    })

    if (!account) {
      return { ...base, status: IMPORT_STATUS.notConnected }
    }

    if (!account.access_token && !account.refresh_token) {
      return { ...base, status: IMPORT_STATUS.permissionRequired, message: "Your Google account has no reusable access token. Sign in with Google again." }
    }

    if (!account.scope?.includes("gmail.readonly")) {
      return { ...base, status: IMPORT_STATUS.permissionRequired, message: "Gmail read permission has not been granted. Sign in with Google again and approve Gmail access." }
    }

    try {
      const messages = await fetchGmailMessages({
        accessToken: account.access_token ?? "",
        refreshToken: account.refresh_token,
        expiresAt: account.expires_at ? account.expires_at * 1_000 : null,
      })

      const parsed = await this.parseEmails(messages.map((message) => toEmailMessage(message, "gmail")))
      // Hide anything already imported so the preview only ever offers new work.
      const applications = await this.withoutDuplicates(userId, parsed)

      return { ...base, status: IMPORT_STATUS.connected, applications }
    } catch (error) {
      console.error("Gmail import failed", error)
      return { ...base, status: IMPORT_STATUS.error, message: "Gmail could not be read. Reconnect Google and confirm Gmail read access, then try again." }
    }
  }

  private async getOutlookPreview(userId: string): Promise<ProviderPreview> {
    const base = { provider: "outlook" as const, label: "Outlook" as const, applications: [], emails: [] }

    const account = await prisma.account.findFirst({
      where: { userId, provider: "azure-ad" },
      select: { id: true, access_token: true, refresh_token: true, expires_at: true, scope: true },
    })

    if (!account) {
      return { ...base, status: IMPORT_STATUS.notConnected }
    }

    if (!account.access_token && !account.refresh_token) {
      return { ...base, status: IMPORT_STATUS.permissionRequired, message: "Your Microsoft account has no reusable access token. Sign in with Microsoft again." }
    }

    if (account.scope && !account.scope.toLowerCase().includes("mail.read")) {
      return { ...base, status: IMPORT_STATUS.permissionRequired, message: "Mail read permission has not been granted. Sign in with Microsoft again and approve mail access." }
    }

    try {
      const { emails, refreshed } = await fetchOutlookMessages({
        accessToken: account.access_token ?? "",
        refreshToken: account.refresh_token,
        expiresAt: account.expires_at ? account.expires_at * 1_000 : null,
      })

      // Graph tokens last about an hour, so a refresh is stored rather than
      // discarded; otherwise every visit would refresh again.
      if (refreshed) {
        await prisma.account.update({
          where: { id: account.id },
          data: {
            access_token: refreshed.accessToken,
            refresh_token: refreshed.refreshToken ?? account.refresh_token,
            expires_at: Math.floor(refreshed.expiresAt / 1000),
          },
        })
      }

      const parsed = await this.parseEmails(emails.map((email) => toEmailMessage(email, "outlook")))
      const applications = await this.withoutDuplicates(userId, parsed)

      return { ...base, status: IMPORT_STATUS.connected, applications }
    } catch (error) {
      console.error("Outlook import failed", error)
      return { ...base, status: IMPORT_STATUS.error, message: "Outlook could not be read. Reconnect Microsoft and confirm mail read access, then try again." }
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

  /** Runs the parser over a batch of messages from any provider. */
  private async parseEmails(emails: EmailMessage[]): Promise<ParsedApplication[]> {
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
