export interface OutlookEmail {
  id: string
  threadId: string
  subject: string
  sender: string
  date: string
  snippet: string
  body: string
}

export interface OutlookAccountTokens {
  accessToken: string
  refreshToken?: string | null
  /** Epoch milliseconds. */
  expiresAt?: number | null
}

/** Raw shape of the fields we request from Microsoft Graph. */
export interface GraphMessage {
  id?: string
  conversationId?: string
  subject?: string
  bodyPreview?: string
  receivedDateTime?: string
  from?: { emailAddress?: { name?: string; address?: string } }
  body?: { contentType?: string; content?: string }
}
