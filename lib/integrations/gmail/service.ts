import { google } from "googleapis"
import type { GmailEmail, GmailAccountTokens } from "./types"

type GmailPayloadPart = {
  mimeType?: string | null
  body?: { data?: string | null } | null
  parts?: GmailPayloadPart[] | null
}

type GmailPayload = {
  mimeType?: string | null
  body?: { data?: string | null } | null
  parts?: GmailPayloadPart[] | null
}

function buildGmailClient(tokens: GmailAccountTokens) {
  const authClient = new google.auth.OAuth2(
    process.env.AUTH_GOOGLE_ID,
    process.env.AUTH_GOOGLE_SECRET,
  )
  authClient.setCredentials({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken ?? undefined,
    expiry_date: tokens.expiresAt ?? undefined,
  })

  return google.gmail({ version: "v1", auth: authClient })
}

function getHeader(headers: Array<{ name?: string | null; value?: string | null }>, key: string) {
  return headers.find((header) => header.name?.toLowerCase() === key.toLowerCase())?.value ?? ""
}

/**
 * Strips an HTML email down to readable text.
 *
 * Recruiting mail is overwhelmingly HTML-only, so without this the parser saw
 * nothing but the subject line and Gmail's snippet.
 */
function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6]|table)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

/**
 * Walks the MIME tree for the message body, preferring text/plain and falling
 * back to a flattened text/html part.
 */
function parseMessageBody(payload: GmailPayload | undefined): string {
  if (!payload) return ""

  const plain = findPart(payload, "text/plain")
  if (plain) return plain

  const html = findPart(payload, "text/html")
  if (html) return htmlToText(html)

  return ""
}

function findPart(payload: GmailPayload | undefined, mimeType: string): string {
  if (!payload) return ""

  if (payload.mimeType === mimeType && payload.body?.data) {
    return decodeBase64Url(payload.body.data)
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const found = findPart(part, mimeType)
      if (found) return found
    }
  }

  return ""
}

function decodeBase64Url(value: string) {
  return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
}

export async function fetchGmailMessages(tokens: GmailAccountTokens): Promise<GmailEmail[]> {
  const gmail = buildGmailClient(tokens)
  const response = await gmail.users.messages.list({
    userId: "me",
    maxResults: 100,
    q: "-in:spam -in:trash",
  })

  const messages = response.data.messages ?? []
  const items = await Promise.all(
    messages.map(async (message) => {
      const messageResponse = await gmail.users.messages.get({
        userId: "me",
        id: message.id!,
        format: "full",
      })
      const msg = messageResponse.data
      const headers = msg.payload?.headers ?? []
      const subject = getHeader(headers, "Subject")
      const from = getHeader(headers, "From")
      const date = getHeader(headers, "Date") || (msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : "")
      return {
        id: msg.id ?? "",
        threadId: msg.threadId ?? "",
        subject,
        sender: from,
        date,
        snippet: msg.snippet ?? "",
        body: parseMessageBody(msg.payload),
      }
    }),
  )

  return items
}
