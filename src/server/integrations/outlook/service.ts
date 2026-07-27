import { htmlToText } from "@server/import/html"
import type { GraphMessage, OutlookAccountTokens, OutlookEmail } from "./types"

/**
 * Microsoft Graph mail access, mirroring lib/integrations/gmail/service.ts.
 *
 * Replaces the previous lib/import/outlook.ts, which returned five hardcoded
 * fake emails about Stripe and Dropbox regardless of the signed-in account.
 *
 * Graph is called over plain fetch rather than the SDK: we need exactly one
 * endpoint, and the SDK would add a sizeable dependency for it.
 */

const GRAPH_MESSAGES_URL = "https://graph.microsoft.com/v1.0/me/messages"
const TOKEN_URL = (tenant: string) => `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`

/** Refreshed credentials, so the caller can persist them. */
export type RefreshedTokens = {
  accessToken: string
  refreshToken?: string | null
  expiresAt: number
}

/**
 * Exchanges a refresh token for a new access token.
 *
 * Graph access tokens last about an hour, and unlike googleapis nothing
 * refreshes them for us, so this runs whenever the stored token is close to
 * expiring.
 */
export async function refreshOutlookToken(refreshToken: string): Promise<RefreshedTokens | null> {
  const clientId = process.env.AUTH_MICROSOFT_ID
  const clientSecret = process.env.AUTH_MICROSOFT_SECRET
  const tenant = process.env.AUTH_MICROSOFT_TENANT_ID || "common"

  if (!clientId || !clientSecret) return null

  const response = await fetch(TOKEN_URL(tenant), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      scope: "openid profile email offline_access Mail.Read",
    }),
  })

  if (!response.ok) {
    console.error(`[outlook] token refresh failed with ${response.status}`)
    return null
  }

  const data = (await response.json()) as {
    access_token?: string
    refresh_token?: string
    expires_in?: number
  }

  if (!data.access_token) return null

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  }
}

/** Refresh a minute early so a request cannot expire mid-flight. */
function isExpired(expiresAt?: number | null): boolean {
  if (!expiresAt) return false
  return expiresAt - 60_000 <= Date.now()
}

function toEmail(message: GraphMessage): OutlookEmail {
  const address = message.from?.emailAddress
  const sender = address?.name && address?.address
    ? `${address.name} <${address.address}>`
    : address?.address ?? address?.name ?? ""

  const content = message.body?.content ?? ""
  const body = message.body?.contentType?.toLowerCase() === "html" ? htmlToText(content) : content

  return {
    id: message.id ?? "",
    threadId: message.conversationId ?? "",
    subject: message.subject ?? "",
    sender,
    date: message.receivedDateTime ?? "",
    snippet: message.bodyPreview ?? "",
    body,
  }
}

export type OutlookFetchResult = {
  emails: OutlookEmail[]
  /** Set when the token was refreshed, so the caller can store it. */
  refreshed?: RefreshedTokens
}

export async function fetchOutlookMessages(
  tokens: OutlookAccountTokens,
  limit = 100,
): Promise<OutlookFetchResult> {
  let accessToken = tokens.accessToken
  let refreshed: RefreshedTokens | undefined

  if ((isExpired(tokens.expiresAt) || !accessToken) && tokens.refreshToken) {
    const next = await refreshOutlookToken(tokens.refreshToken)
    if (next) {
      accessToken = next.accessToken
      refreshed = next
    }
  }

  if (!accessToken) {
    throw new Error("No usable Microsoft access token")
  }

  const url = new URL(GRAPH_MESSAGES_URL)
  url.searchParams.set("$top", String(Math.min(limit, 100)))
  url.searchParams.set("$select", "id,conversationId,subject,bodyPreview,receivedDateTime,from,body")
  url.searchParams.set("$orderby", "receivedDateTime desc")

  const request = (token: string) =>
    fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    })

  let response = await request(accessToken)

  // A 401 can still happen if the stored expiry was wrong; retry once with a
  // freshly minted token before giving up.
  if (response.status === 401 && tokens.refreshToken && !refreshed) {
    const next = await refreshOutlookToken(tokens.refreshToken)
    if (next) {
      refreshed = next
      accessToken = next.accessToken
      response = await request(accessToken)
    }
  }

  if (!response.ok) {
    throw new Error(`Microsoft Graph request failed with ${response.status}`)
  }

  const data = (await response.json()) as { value?: GraphMessage[] }
  const emails = (data.value ?? []).map(toEmail).filter((email) => email.id)

  return { emails, refreshed }
}
