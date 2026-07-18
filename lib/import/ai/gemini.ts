import type { EmailMessage, ParsedApplication, ProviderSource } from "../types"

const providerLabels: Record<string, ProviderSource> = {
  gmail: "Gmail",
  outlook: "Outlook",
}

type ParsedClassification =
  | "Job Application"
  | "OA"
  | "Interview"
  | "Rejection"
  | "Offer"
  | "Recruiter Outreach"
  | "Referral"

type GeminiParseResponse = {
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

const DETAILED_PROMPT = `You are a strict recruiting-email parser. Classify the email into exactly one of these values: Job Application, OA, Interview, Rejection, Offer, Recruiter Outreach, Referral. Return null for anything else, especially OTPs, bank emails, shopping receipts, newsletters, marketing, security reminders, profile views, general notifications, and other non-job content. If the email is job-related, return a JSON object with: classification, company, role, status, platform, appliedDate, deadline, interviewDate, location, salary, recruiterEmail, recruiterName, jobUrl, notes, confidence. Do not use Unknown or placeholder values. If the information is weak, ambiguous, or not confidently job-related, return null. Return JSON only.`

const SIMPLIFIED_PROMPT = `You are a strict recruiting-email parser. Determine whether the email is clearly job-related. If it is probably job-related, return a JSON object with: classification, company, role, status, platform, confidence, recruiterEmail, jobUrl, notes. Return null for non-job content, weak signals, or ambiguous cases. Return JSON only.`

const MIN_CONFIDENCE = 0.7

function normalizeText(input: string): string {
  return input.replace(/\s+/g, " ").trim()
}

function sanitizeString(value: string | null | undefined): string | undefined {
  const trimmed = value?.toString().trim()
  if (!trimmed) return undefined
  const lowered = trimmed.toLowerCase()
  if (["unknown", "n/a", "na", "tbd", "none", "null", "undefined"].includes(lowered)) {
    return undefined
  }
  return trimmed
}

function normalizeClassification(value: string | null | undefined): ParsedClassification | null {
  switch (value?.toLowerCase()) {
    case "job application":
      return "Job Application"
    case "oa":
      return "OA"
    case "interview":
      return "Interview"
    case "rejection":
      return "Rejection"
    case "offer":
      return "Offer"
    case "recruiter outreach":
      return "Recruiter Outreach"
    case "referral":
      return "Referral"
    default:
      return null
  }
}

function inferPlatform(text: string): string {
  const normalized = text.toLowerCase()

  if (normalized.includes("linkedin")) return "LinkedIn"
  if (normalized.includes("greenhouse")) return "Greenhouse"
  if (normalized.includes("lever")) return "Lever"
  if (normalized.includes("workday")) return "Workday"
  if (normalized.includes("unstop")) return "Unstop"
  if (normalized.includes("superset")) return "Superset"
  if (normalized.includes("ashby")) return "Ashby"
  if (normalized.includes("careers") || normalized.includes("career portal")) return "Company site"
  if (normalized.includes("indeed")) return "Indeed"
  if (normalized.includes("wellfound")) return "Wellfound"
  return "Company site"
}

function inferDate(text: string): string | undefined {
  const patterns = [
    /\b(\d{4}-\d{2}-\d{2})\b/,
    /\b(\d{4}\/\d{2}\/\d{2})\b/,
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(\d{4})\b/i,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) {
      return match[1]
    }
    if (match?.[2] && match?.[3]) {
      const month = match[1].slice(0, 3).toLowerCase()
      const monthMap: Record<string, string> = {
        jan: "01",
        feb: "02",
        mar: "03",
        apr: "04",
        may: "05",
        jun: "06",
        jul: "07",
        aug: "08",
        sep: "09",
        oct: "10",
        nov: "11",
        dec: "12",
      }
      return `${match[3]}-${monthMap[month] ?? "01"}-${String(match[2]).padStart(2, "0")}`
    }
  }

  return undefined
}

function inferUrl(text: string): string | undefined {
  const match = text.match(/https?:\/\/[^\s]+/i)
  return match?.[0]
}

function inferCompanyHeuristic(text: string, from: string): string | undefined {
  const patterns = [
    /(?:application|interview|offer|rejection|recruiter|referral|assessment)\s+(?:to|from|with|at|via)\s+([A-Z][A-Za-z0-9.&' -]{2,40})/i,
    /(?:from|by)\s+([A-Z][A-Za-z0-9.&' -]{2,40})\s+(?:for|about|re:)/i,
    /\bto\s+([A-Z][A-Za-z0-9.&' -]{2,40})\s+has been/i,
    /\b([A-Z][A-Za-z0-9.&' -]{2,40})\s+(?:application|interview|offer|assessment|role)/i,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const candidate = match[1]
        .trim()
        .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "")
        .replace(/\s+(has|been|received|for|to|from|by|with|at|via|re)\b.*$/i, "")
      if (candidate && !/^(has|been|received|for|to|from|by|with|at|via|re)$/i.test(candidate)) {
        return candidate
      }
    }
  }

  const fromDomain = from.match(/@([a-z0-9.-]+\.[a-z]{2,})/i)?.[1]
  if (fromDomain) {
    const domain = fromDomain.replace(/^www\./i, "").split(".")[0]
    if (domain && !["gmail", "outlook", "mail", "google", "yahoo", "hotmail", "live", "linkedin", "noreply"].includes(domain)) {
      return domain.charAt(0).toUpperCase() + domain.slice(1)
    }
  }

  return undefined
}

function isMeaningfulRole(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase()
  if (!normalized) {
    return false
  }

  const forbidden = [
    "application",
    "interview",
    "offer",
    "assessment",
    "screening",
    "invitation",
    "position",
    "role",
    "title",
    "follow-up",
    "follow up",
    "status",
    "update",
    "received",
    "recruiter outreach",
    "recruiter",
    "candidate",
    "job",
    "opportunity",
    "career",
    "email",
    "please",
    "join",
    "us",
    "we",
    "you",
    "the",
    "an",
  ]

  if (forbidden.some((entry) => normalized === entry || normalized.includes(entry))) {
    return false
  }

  const roleTerms = [
    "software",
    "engineer",
    "developer",
    "product",
    "design",
    "designer",
    "data",
    "analyst",
    "manager",
    "lead",
    "principal",
    "staff",
    "architect",
    "research",
    "researcher",
    "operations",
    "support",
    "customer",
    "success",
    "solutions",
    "sales",
    "marketing",
    "content",
    "account",
    "executive",
    "consultant",
    "finance",
    "hr",
    "qa",
    "security",
    "sre",
    "devops",
    "platform",
    "cloud",
    "infrastructure",
    "ml",
    "ai",
    "scientist",
    "program",
    "coordinator",
    "specialist",
    "intern",
  ]

  return roleTerms.some((term) => normalized.includes(term))
}

function inferRoleHeuristic(text: string): string | undefined {
  const patterns = [
    /(?:for|position|role|title|as)\s+([A-Z][A-Za-z0-9/&().-]+(?:\s+[A-Za-z0-9/&().-]+){0,3})/i,
    /—\s+([A-Z][A-Za-z0-9/&().-]+(?:\s+[A-Za-z0-9/&().-]+){0,3})/,
    /:\s+([A-Z][A-Za-z0-9/&().-]+(?:\s+[A-Za-z0-9/&().-]+){0,3})/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const candidate = match[1]
        .trim()
        .replace(/\s+(received|invitation|application|offer|assessment|scheduled|joined|join|interview|screening|stage|for|to|from|with|at|via|please)$/i, "")
        .split(/\s+and\s+/i)[0]
        .split(/\s+/)
        .slice(0, 8)
        .join(" ")
      if (candidate && isMeaningfulRole(candidate)) {
        return candidate
      }
    }
  }

  return undefined
}

function inferRecruiterEmail(text: string): string | undefined {
  const match = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)
  return match?.[0]
}

function inferRecruiterName(from: string): string | undefined {
  const trimmed = from.split("<")[0]?.trim()
  return trimmed || undefined
}

function classifyStatus(classification: ParsedClassification): string {
  switch (classification) {
    case "Job Application":
      return "Applied"
    case "OA":
      return "OA"
    case "Interview":
      return "Interview"
    case "Rejection":
      return "Rejected"
    case "Offer":
      return "Offer"
    case "Recruiter Outreach":
      return "Recruiter Outreach"
    case "Referral":
      return "Referral"
  }
}

function buildPrompt(promptText: string, email: EmailMessage) {
  const text = normalizeText(`${email.subject}\n${email.snippet}\n${email.body}`)
  return `${promptText}\n\nEmail subject: ${email.subject}\nEmail from: ${email.from}\nEmail body:\n${text}`
}

function extractJson(text: string): GeminiParseResponse | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  const candidate = trimmed.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim()
  const start = candidate.indexOf("{")
  const end = candidate.lastIndexOf("}")

  if (start === -1 || end <= start) {
    return null
  }

  try {
    return JSON.parse(candidate.slice(start, end + 1)) as GeminiParseResponse
  } catch {
    return null
  }
}

async function callGemini(prompt: string): Promise<GeminiParseResponse | null> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return null
  }

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  })

  if (!response.ok) {
    console.error(`[parser] Gemini request failed with ${response.status}`)
    return null
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ""
  return extractJson(text)
}

function buildCandidate(email: EmailMessage, payload: GeminiParseResponse): ParsedApplication | null {
  const classification = normalizeClassification(payload.classification ?? null)
  if (!classification) {
    return null
  }

  const company = sanitizeString(payload.company)
  const role = sanitizeString(payload.role)
  const confidence = typeof payload.confidence === "number" ? payload.confidence : 0
  const platform = sanitizeString(payload.platform) ?? inferPlatform(`${email.subject}\n${email.snippet}\n${email.body}`)
  const status = sanitizeString(payload.status) ?? classifyStatus(classification)
  const appliedDate = sanitizeString(payload.appliedDate) ?? inferDate(`${email.subject}\n${email.snippet}\n${email.body}`)
  const deadline = sanitizeString(payload.deadline) ?? inferDate(`${email.subject}\n${email.snippet}\n${email.body}`)
  const interviewDate = sanitizeString(payload.interviewDate) ?? inferDate(`${email.subject}\n${email.snippet}\n${email.body}`)
  const location = sanitizeString(payload.location)
  const salary = sanitizeString(payload.salary)
  const recruiterEmail = sanitizeString(payload.recruiterEmail) ?? inferRecruiterEmail(`${email.subject}\n${email.snippet}\n${email.body}`)
  const recruiterName = sanitizeString(payload.recruiterName) ?? inferRecruiterName(email.from)
  const jobUrl = sanitizeString(payload.jobUrl) ?? inferUrl(`${email.subject}\n${email.snippet}\n${email.body}`)
  const notes = sanitizeString(payload.notes) ?? `${classification} parsed from email.`

  if (!company || !role || !isMeaningfulRole(role) || confidence < MIN_CONFIDENCE) {
    return null
  }

  return {
    company,
    role,
    platform,
    status,
    location,
    salary,
    appliedDate,
    interviewDate,
    deadline,
    jobUrl,
    notes,
    recruiterEmail,
    recruiterName,
    confidenceScore: confidence,
    originalEmailId: email.id,
    emailSubject: email.subject,
    threadId: email.threadId,
    source: providerLabels[email.provider],
  }
}

function buildHeuristicCandidate(email: EmailMessage): ParsedApplication | null {
  const text = `${email.subject}\n${email.snippet}\n${email.body}`
  const normalized = text.toLowerCase()

  const nonJobSignals = ["otp", "one time password", "bank", "invoice", "receipt", "shopping", "newsletter", "marketing", "security alert", "profile view", "viewed your profile", "password reset", "welcome to", "unsubscribe", "google account data"]
  if (nonJobSignals.some((signal) => normalized.includes(signal))) {
    return null
  }

  const classification = [
    [/\b(online assessment|assessment invitation|technical assessment|coding assessment|oa|online test)\b/i, "OA"],
    [/\b(interview|phone screen|video interview|onsite interview|final interview|panel interview|screening)\b/i, "Interview"],
    [/\b(offer|offer letter|congratulations)\b/i, "Offer"],
    [/\b(rejected|declined|not moving forward|no longer progressing|we regret|regret)\b/i, "Rejection"],
    [/\b(recruiter|talent acquisition|reaching out|follow-up|would you be interested|interested in speaking)\b/i, "Recruiter Outreach"],
    [/\b(referral|referred by|recommended by|sourced by|referral request)\b/i, "Referral"],
    [/\b(application|applied|application received|application update|resume reviewed|resume shortlisted|application viewed|status changed|shortlisted)\b/i, "Job Application"],
  ].find((entry) => (entry[0] instanceof RegExp ? entry[0].test(text) : false))

  if (!classification) {
    return null
  }

  const company = inferCompanyHeuristic(text, email.from)
  const role = inferRoleHeuristic(text)
  const platform = inferPlatform(text)
  const confidence = Math.min(0.99, 0.72 + (company ? 0.08 : 0) + (role ? 0.08 : 0) + (platform ? 0.04 : 0) + (inferUrl(text) ? 0.05 : 0))

  if (!company || !role || !isMeaningfulRole(role) || confidence < MIN_CONFIDENCE) {
    return null
  }

  return {
    company,
    role,
    platform,
    status: classifyStatus(classification[1] as ParsedClassification),
    location: undefined,
    salary: undefined,
    appliedDate: inferDate(text),
    interviewDate: inferDate(text),
    deadline: inferDate(text),
    jobUrl: inferUrl(text),
    notes: `${classification[1]} parsed via heuristic fallback.`,
    recruiterEmail: inferRecruiterEmail(text),
    recruiterName: inferRecruiterName(email.from),
    confidenceScore: confidence,
    originalEmailId: email.id,
    emailSubject: email.subject,
    threadId: email.threadId,
    source: providerLabels[email.provider],
  }
}

function logParseOutcome(email: EmailMessage, result: { candidate: ParsedApplication | null; classification: ParsedClassification | null; reason: string }, attempt: string) {
  const confidence = result.candidate?.confidenceScore ?? 0
  const company = result.candidate?.company ?? "n/a"
  const role = result.candidate?.role ?? "n/a"
  const message = `[parser:${attempt}] subject="${email.subject}" classification=${result.classification ?? "discarded"} confidence=${confidence.toFixed(2)} company=${company} role=${role} reason=${result.reason}`

  if (result.candidate) {
    console.info(message)
  } else {
    console.warn(message)
  }
}

export async function parseWithGemini(email: EmailMessage): Promise<ParsedApplication | null> {
  const detailedPrompt = buildPrompt(DETAILED_PROMPT, email)
  const detailedPayload = await callGemini(detailedPrompt)
  const detailedCandidate = buildCandidate(email, detailedPayload ?? {})

  if (detailedCandidate) {
    logParseOutcome(email, { candidate: detailedCandidate, classification: normalizeClassification(detailedPayload?.classification ?? null), reason: "accepted" }, "detailed")
    return detailedCandidate
  }

  const simplifiedPrompt = buildPrompt(SIMPLIFIED_PROMPT, email)
  const simplifiedPayload = await callGemini(simplifiedPrompt)
  const simplifiedCandidate = buildCandidate(email, simplifiedPayload ?? {})

  if (simplifiedCandidate) {
    logParseOutcome(email, { candidate: simplifiedCandidate, classification: normalizeClassification(simplifiedPayload?.classification ?? null), reason: "accepted-after-simplified-retry" }, "simplified")
    return simplifiedCandidate
  }

  const heuristicCandidate = buildHeuristicCandidate(email)
  if (heuristicCandidate) {
    logParseOutcome(email, { candidate: heuristicCandidate, classification: normalizeClassification(null), reason: "accepted-with-heuristic-fallback" }, "heuristic")
    return heuristicCandidate
  }

  const reason = detailedPayload?.classification ? "weak-confidence-or-missing-fields" : "non-job-or-unparseable"
  logParseOutcome(email, { candidate: null, classification: null, reason }, "discarded")
  return null
}

export default parseWithGemini

