import { geminiConfigured, googleConfigured, microsoftConfigured } from "@server/config/health"
import { prisma } from "@server/db/client"
import { fetchGmailMessages } from "@server/integrations/gmail/service"
import type { GmailEmail } from "@server/integrations/gmail/types"
import { fetchOutlookMessages } from "@server/integrations/outlook/service"
import type { OutlookEmail } from "@server/integrations/outlook/types"
import { parseWithGemini } from "./ai/gemini"
import { aiActuallyRan, describeParserFailure, resetParserRun } from "./ai/runtime"
import { IMPORT_STATUS, PARSER_CONCURRENCY, SCAN_MESSAGE_LIMIT } from "./constants"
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

/**
 * True when the provider says the grant itself is dead.
 *
 * Google answers `invalid_grant` once a refresh token is revoked or expires,
 * which no amount of retrying fixes — the user has to consent again. Treating
 * it as a generic failure produced "Gmail could not be reached", which reads
 * like an outage and gives no idea what to do.
 */
function isExpiredGrant(error: unknown): boolean {
  const text = String(
    (error as { response?: { data?: { error?: string } } })?.response?.data?.error ??
      (error as Error)?.message ??
      error,
  ).toLowerCase()

  return (
    text.includes("invalid_grant") ||
    text.includes("invalid_token") ||
    text.includes("token has been expired or revoked")
  )
}

export class ImportService {
  /**
   * Reports connection state without touching either mailbox.
   *
   * Scanning used to happen on every page load, which made /import slow, burnt
   * Gemini quota on every refresh, and hammered the provider APIs. The page
   * now loads instantly and the user asks for a scan when they want one.
   */
  async getConnectionState(userId: string): Promise<CombinedImportPreview> {
    const [gmail, outlook] = await Promise.all([
      this.getGmailState(userId),
      this.getOutlookState(userId),
    ])

    return this.combine([gmail, outlook], [])
  }

  /** Reads both mailboxes and parses what it finds. */
  async scanMailboxes(userId: string): Promise<CombinedImportPreview> {
    const [gmail, outlook] = await Promise.all([
      this.scanProvider(userId, await this.getGmailState(userId)),
      this.scanProvider(userId, await this.getOutlookState(userId)),
    ])

    return this.combine([gmail, outlook], [...gmail.applications, ...outlook.applications])
  }

  private combine(providers: ProviderPreview[], applications: ParsedApplication[]): CombinedImportPreview {
    // One usable mailbox is enough for the page to be worth showing. Otherwise
    // surface the most actionable problem rather than an arbitrary one.
    const priority: ImportStatus[] = [
      IMPORT_STATUS.connected,
      IMPORT_STATUS.idle,
      IMPORT_STATUS.reauthRequired,
      IMPORT_STATUS.permissionRequired,
      IMPORT_STATUS.error,
      IMPORT_STATUS.notConnected,
      IMPORT_STATUS.notConfigured,
    ]

    const status =
      priority.find((candidate) => providers.some((provider) => provider.status === candidate)) ??
      IMPORT_STATUS.notConnected

    return { status, providers, applications, aiEnabled: geminiConfigured() }
  }

  private async getGmailState(userId: string): Promise<ProviderPreview> {
    const base = { provider: "gmail" as const, label: "Gmail" as const, applications: [], emails: [] }

    if (!googleConfigured()) {
      return {
        ...base,
        status: IMPORT_STATUS.notConfigured,
        message: "Google OAuth credentials are missing. Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to .env.local.",
      }
    }

    const account = await prisma.account.findFirst({
      where: { userId, provider: "google" },
      select: { access_token: true, refresh_token: true, expires_at: true, scope: true },
    })

    if (!account) return { ...base, status: IMPORT_STATUS.notConnected }

    if (!account.access_token && !account.refresh_token) {
      return {
        ...base,
        status: IMPORT_STATUS.reauthRequired,
        message: "Your Google account has no reusable token. Reconnect to continue.",
      }
    }

    if (!account.scope?.includes("gmail.readonly")) {
      return {
        ...base,
        status: IMPORT_STATUS.permissionRequired,
        message: "Gmail read permission was not granted. Reconnect and approve Gmail access.",
      }
    }

    return { ...base, status: IMPORT_STATUS.idle }
  }

  private async getOutlookState(userId: string): Promise<ProviderPreview> {
    const base = { provider: "outlook" as const, label: "Outlook" as const, applications: [], emails: [] }

    if (!microsoftConfigured()) {
      return {
        ...base,
        status: IMPORT_STATUS.notConfigured,
        message:
          "Microsoft OAuth credentials are missing, so sign-in would fail with AADSTS900144. Add AUTH_MICROSOFT_ID and AUTH_MICROSOFT_SECRET to .env.local.",
      }
    }

    const account = await prisma.account.findFirst({
      where: { userId, provider: "azure-ad" },
      select: { id: true, access_token: true, refresh_token: true, expires_at: true, scope: true },
    })

    if (!account) return { ...base, status: IMPORT_STATUS.notConnected }

    if (!account.access_token && !account.refresh_token) {
      return {
        ...base,
        status: IMPORT_STATUS.reauthRequired,
        message: "Your Microsoft account has no reusable token. Reconnect to continue.",
      }
    }

    if (account.scope && !account.scope.toLowerCase().includes("mail.read")) {
      return {
        ...base,
        status: IMPORT_STATUS.permissionRequired,
        message: "Mail read permission was not granted. Reconnect and approve mail access.",
      }
    }

    return { ...base, status: IMPORT_STATUS.idle }
  }

  /** Scans one mailbox, but only when its state says it is ready. */
  private async scanProvider(userId: string, state: ProviderPreview): Promise<ProviderPreview> {
    if (state.status !== IMPORT_STATUS.idle) return state

    try {
      const emails =
        state.provider === "gmail"
          ? await this.readGmail(userId)
          : await this.readOutlook(userId)

      // Track this run so a configured-but-rejected key is distinguishable
      // from a working one; both used to look identical.
      resetParserRun(geminiConfigured())
      const parsed = await this.parseEmails(emails)
      // Hide anything already imported so the preview only offers new work.
      const applications = await this.withoutDuplicates(userId, parsed)

      return {
        ...state,
        status: IMPORT_STATUS.connected,
        applications,
        scan: {
          scanned: emails.length,
          matched: parsed.length,
          rejected: emails.length - parsed.length,
          duplicates: parsed.length - applications.length,
          aiEnabled: geminiConfigured(),
          aiWorked: aiActuallyRan(),
          aiProblem: describeParserFailure(),
        },
      }
    } catch (error) {
      console.error(`${state.label} scan failed`, error)

      if (isExpiredGrant(error)) {
        return {
          ...state,
          status: IMPORT_STATUS.reauthRequired,
          message: `Your ${state.label} connection expired or was revoked. Reconnect to resume importing.`,
        }
      }

      return {
        ...state,
        status: IMPORT_STATUS.error,
        message: `${state.label} could not be read. Check your connection and try again.`,
      }
    }
  }

  private async readGmail(userId: string): Promise<EmailMessage[]> {
    const account = await prisma.account.findFirst({
      where: { userId, provider: "google" },
      select: { access_token: true, refresh_token: true, expires_at: true },
    })

    const messages = await fetchGmailMessages(
      {
        accessToken: account?.access_token ?? "",
        refreshToken: account?.refresh_token,
        expiresAt: account?.expires_at ? account.expires_at * 1_000 : null,
      },
      { limit: SCAN_MESSAGE_LIMIT },
    )

    return messages.map((message) => toEmailMessage(message, "gmail"))
  }

  private async readOutlook(userId: string): Promise<EmailMessage[]> {
    const account = await prisma.account.findFirst({
      where: { userId, provider: "azure-ad" },
      select: { id: true, access_token: true, refresh_token: true, expires_at: true },
    })

    const { emails, refreshed } = await fetchOutlookMessages({
      accessToken: account?.access_token ?? "",
      refreshToken: account?.refresh_token,
      expiresAt: account?.expires_at ? account.expires_at * 1_000 : null,
    })

    // Graph tokens last about an hour and nothing refreshes them for us, so a
    // refresh is stored rather than discarded.
    if (refreshed && account) {
      await prisma.account.update({
        where: { id: account.id },
        data: {
          access_token: refreshed.accessToken,
          refresh_token: refreshed.refreshToken ?? account.refresh_token,
          expires_at: Math.floor(refreshed.expiresAt / 1000),
        },
      })
    }

    return emails.map((email) => toEmailMessage(email, "outlook"))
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
