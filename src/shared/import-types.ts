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

export type ImportStatus =
  | "connected"
  | "not-connected"
  /** Credentials for this provider are missing from the environment. */
  | "not-configured"
  /** Connected once, but the grant expired or was revoked. Needs a re-consent. */
  | "reauth-required"
  | "permission-required"
  | "error"
  /** Connected and ready, but no scan has been run in this session. */
  | "idle"

/**
 * What a scan actually did.
 *
 * Without this the import page could only say "0 applications", which looks
 * identical whether nothing was scanned, nothing matched, or the AI parser was
 * never configured in the first place.
 */
export interface ScanDiagnostics {
  scanned: number
  matched: number
  rejected: number
  duplicates: number
  /** A key is configured. Says nothing about whether it works. */
  aiEnabled: boolean
  /** The AI returned at least one usable response during this scan. */
  aiWorked: boolean
  /** Why the AI did not run, when it didn't. */
  aiProblem?: string
}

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
  scan?: ScanDiagnostics
}

/** Every mailbox, plus the merged list the UI renders. */
export interface CombinedImportPreview {
  status: ImportStatus
  providers: ProviderPreview[]
  applications: ParsedApplication[]
  aiEnabled: boolean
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
