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
