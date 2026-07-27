export interface GmailEmail {
  id: string
  threadId: string
  subject: string
  sender: string
  date: string
  snippet: string
  body: string
}

export interface GmailAccountTokens {
  accessToken: string
  refreshToken?: string | null
  expiresAt?: number | null
}
