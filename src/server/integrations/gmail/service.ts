import { google } from "googleapis"
import { htmlToText } from "@server/import/html"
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

/** Applicant tracking systems and job boards that send application mail. */
const JOB_MAIL_SENDERS = [
  "linkedin.com",
  "naukri.com",
  "indeed.com",
  "unstop.com",
  "internshala.com",
  "myworkday.com",
  "workday.com",
  "greenhouse.io",
  "lever.co",
  "ashbyhq.com",
  "smartrecruiters.com",
  "icims.com",
  "successfactors.com",
  "taleo.net",
  "wellfound.com",
  "hirist.com",
  "instahyre.com",
  "cutshort.io",
]

const JOB_MAIL_SUBJECTS = [
  "application",
  "applying",
  "applied",
  "interview",
  "assessment",
  "shortlisted",
  "candidature",
  "offer",
  "hiring",
  "recruitment",
  "opportunity",
]

/**
 * Narrows the mailbox to plausible job mail before anything is parsed.
 *
 * Scanning the most recent hundred messages meant reading mostly newsletters
 * and notifications, so a real application sent three weeks ago was never even
 * fetched. Filtering at the provider is free, and it lets a scan reach much
 * further back for the same cost.
 */
export const JOB_MAIL_QUERY = [
  "-in:spam",
  "-in:trash",
  "newer_than:1y",
  `(subject:(${JOB_MAIL_SUBJECTS.join(" OR ")})`,
  `OR from:(${JOB_MAIL_SENDERS.join(" OR ")})`,
  `OR "your application" OR "application received" OR "thank you for applying")`,
].join(" ")

export type GmailFetchOptions = {
  /** How many messages to read. Paginated behind the scenes. */
  limit?: number
  /** Gmail search query. Defaults to job-related mail only. */
  query?: string
}

export async function fetchGmailMessages(
  tokens: GmailAccountTokens,
  options: GmailFetchOptions = {},
): Promise<GmailEmail[]> {
  const limit = options.limit ?? 100
  const query = options.query ?? JOB_MAIL_QUERY
  const gmail = buildGmailClient(tokens)

  // Gmail caps a page at 500; walk pages until we have what was asked for.
  const ids: string[] = []
  let pageToken: string | undefined

  while (ids.length < limit) {
    const response = await gmail.users.messages.list({
      userId: "me",
      maxResults: Math.min(limit - ids.length, 500),
      q: query,
      pageToken,
    })

    for (const message of response.data.messages ?? []) {
      if (message.id) ids.push(message.id)
    }

    pageToken = response.data.nextPageToken ?? undefined
    if (!pageToken) break
  }

  const wanted = ids.slice(0, limit)

  // Each message is a separate API call, so fetch a few at a time rather than
  // opening one connection per message.
  const items: GmailEmail[] = []
  const batchSize = 10

  for (let start = 0; start < wanted.length; start += batchSize) {
    const batch = await Promise.all(
      wanted.slice(start, start + batchSize).map(async (id) => {
        const messageResponse = await gmail.users.messages.get({ userId: "me", id, format: "full" })
        const msg = messageResponse.data
        const headers = msg.payload?.headers ?? []
        return {
          id: msg.id ?? "",
          threadId: msg.threadId ?? "",
          subject: getHeader(headers, "Subject"),
          sender: getHeader(headers, "From"),
          date:
            getHeader(headers, "Date") ||
            (msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : ""),
          snippet: msg.snippet ?? "",
          body: parseMessageBody(msg.payload),
        }
      }),
    )
    items.push(...batch)
  }

  return items
}
