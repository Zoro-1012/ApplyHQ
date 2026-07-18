import { fetchGmailMessages } from "@/lib/integrations/gmail/service"
import type { GmailAccountTokens } from "@/lib/integrations/gmail/types"
import type { EmailMessage, ParsedApplication } from "./types"
import { parseWithGemini } from "./ai/gemini"

export const provider = "gmail" as const

export async function fetchGmailEmails(tokens: GmailAccountTokens): Promise<ParsedApplication[]> {
  const messages = await fetchGmailMessages(tokens)

  const emails: EmailMessage[] = messages.map((message) => ({
    id: message.id,
    threadId: message.threadId,
    provider,
    subject: message.subject,
    from: message.sender,
    date: message.date,
    snippet: message.snippet,
    body: message.body,
  }))

  // Send each email to Gemini (via isolated adapter). If Gemini returns null, discard.
  const parsed: (ParsedApplication | null)[] = await Promise.all(emails.map((e) => parseWithGemini(e)))

  return parsed.filter(Boolean) as ParsedApplication[]
}
