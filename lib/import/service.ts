import { prisma } from "@/lib/prisma"
import { fetchGmailMessages } from "@/lib/integrations/gmail/service"
import type { GmailAccountTokens } from "@/lib/integrations/gmail/types"
import { parseWithGemini } from "./ai/gemini"
import { IMPORT_STATUS } from "./constants"
import type { EmailMessage, ImportResult, ParsedApplication } from "./types"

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
      const applications = await this.fetchAndParseApplications({
        accessToken: account.access_token ?? "",
        refreshToken: account.refresh_token,
        expiresAt: account.expires_at ? account.expires_at * 1_000 : null,
      })

      return { status: IMPORT_STATUS.connected, applications, emails: [] }
    } catch (error) {
      console.error("Gmail import failed", error)
      return { status: IMPORT_STATUS.error, applications: [], emails: [], message: "Gmail could not be read. Reconnect Google and confirm Gmail read access, then try again." }
    }
  }

  async importApplications(userId: string, applications: ParsedApplication[]): Promise<number> {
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
        notes: this.buildNotes(application),
      })),
    })

    return applications.length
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

    const parsed = await Promise.all(emails.map((email) => parseWithGemini(email)))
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
