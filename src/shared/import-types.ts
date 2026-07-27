export type ImportProvider = "gmail" | "outlook"
export type ProviderSource = "Gmail" | "Outlook"

export interface EmailMessage {
  id: string
  threadId: string
  provider: ImportProvider
  subject: string
  from: string
  date: string
  snippet: string
  body: string
}

export interface ParsedApplication {
  company: string
  role: string
  platform: string
  status: string
  location?: string
  salary?: string
  appliedDate?: string
  interviewDate?: string
  deadline?: string
  jobUrl?: string
  notes?: string
  recruiterEmail?: string
  recruiterName?: string
  confidenceScore: number
  originalEmailId: string
  emailSubject: string
  threadId?: string
  source: ProviderSource
}

export interface ImportPreviewItem extends ParsedApplication {
  selected: boolean
}

export type ImportStatus = "connected" | "not-connected" | "permission-required" | "error"

export interface ImportResult {
  status: ImportStatus
  applications: ParsedApplication[]
  emails: EmailMessage[]
  message?: string
}

/** One mailbox's outcome. Each provider reports independently so a working
 *  connection is never hidden by a broken one. */
export interface ProviderPreview extends ImportResult {
  provider: ImportProvider
  label: ProviderSource
}

/** Every mailbox, plus the merged list the UI renders. */
export interface CombinedImportPreview {
  status: ImportStatus
  providers: ProviderPreview[]
  applications: ParsedApplication[]
}

export interface ParserResponse {
  classification?: string | null
  company?: string | null
  role?: string | null
  status?: string | null
  platform?: string | null
  appliedDate?: string | null
  deadline?: string | null
  interviewDate?: string | null
  location?: string | null
  salary?: string | null
  recruiterEmail?: string | null
  recruiterName?: string | null
  jobUrl?: string | null
  notes?: string | null
  confidence?: number | null
  reason?: string | null
}
