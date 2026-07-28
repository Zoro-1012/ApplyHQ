import type { EmailMessage, ParsedApplication, ParserResponse, ProviderSource } from "@shared/import-types"
import {
  GEMINI_ENDPOINT,
  GEMINI_MODEL,
  PARSER_CONFIDENCE_THRESHOLD,
  PARSER_FALLBACK_CONFIDENCE,
  PARSER_NON_JOB_SIGNALS,
  PARSER_RETRY_ATTEMPTS,
  PARSER_RETRY_BACKOFF_MS,
} from "../constants"
import { emailDateToIso, findLabelledDate, normalizeToIsoDate } from "@shared/dates"
import { resolvePlatform, toApplicationStatus } from "../normalize"
import { aiCallsHalted, haltAiCalls, recordAttempt, recordFailure, recordSuccess } from "./runtime"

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

type GeminiParseResponse = ParserResponse

const DETAILED_PROMPT = `You are a strict recruiting-email parser. Classify the email into exactly one of these values: Job Application, OA, Interview, Rejection, Offer, Recruiter Outreach, Referral. Return null for anything else, especially OTPs, bank emails, shopping receipts, newsletters, marketing, security reminders, profile views, general notifications, and other non-job content. If the email is job-related, return a JSON object with: classification, company, role, status, platform, appliedDate, deadline, interviewDate, location, salary, recruiterEmail, recruiterName, jobUrl, notes, confidence. Do not use Unknown or placeholder values. If the information is weak, ambiguous, or not confidently job-related, return null. Return JSON only.`

const SIMPLIFIED_PROMPT = `You are a strict recruiting-email parser. Determine whether the email is clearly job-related. If it is probably job-related, return a JSON object with: classification, company, role, status, platform, confidence, recruiterEmail, jobUrl, notes. Return null for non-job content, weak signals, or ambiguous cases. Return JSON only.`

const MIN_CONFIDENCE = PARSER_CONFIDENCE_THRESHOLD

function normalizeText(input: string): string {
  return input.replace(/\s+/g, " ").trim()
}

const PLACEHOLDER_VALUES = [
  "unknown",
  "n/a",
  "na",
  "tbd",
  "none",
  "null",
  "undefined",
  "not specified",
  "not mentioned",
  "not available",
  "not provided",
  "unspecified",
  "-",
  "--",
]

function sanitizeString(value: string | null | undefined): string | undefined {
  const trimmed = value?.toString().trim()
  if (!trimmed) return undefined
  if (PLACEHOLDER_VALUES.includes(trimmed.toLowerCase())) return undefined
  return trimmed
}

/**
 * Words that are never a company name.
 *
 * The heuristic company matcher used to happily return things like "email" or
 * "Team", which is how a row titled `email — Software Development Engineer`
 * ended up saved. A company also has to look like a name rather than a
 * sentence fragment.
 */
const NON_COMPANY_WORDS = new Set([
  "email", "mail", "inbox", "team", "hiring", "careers", "career", "jobs", "job",
  "recruiting", "recruitment", "recruiter", "talent", "hr", "noreply", "no-reply",
  "notification", "notifications", "alert", "alerts", "update", "updates", "info",
  "support", "help", "admin", "service", "services", "account", "accounts",
  "application", "applications", "apply", "candidate", "the", "your", "our", "you",
  "we", "us", "here", "this", "that", "today", "new", "please", "thanks", "thank",
  "hello", "hi", "dear", "regards", "opportunity", "opportunities", "position",
  "role", "interview", "offer", "assessment", "google", "linkedin", "unknown",
])

function isMeaningfulCompany(value: string | undefined): value is string {
  const trimmed = value?.trim()
  if (!trimmed) return false

  const lowered = trimmed.toLowerCase()
  if (NON_COMPANY_WORDS.has(lowered)) return false
  // Single letters and bare numbers are noise.
  if (trimmed.length < 2) return false
  if (/^\d+$/.test(trimmed)) return false
  // Must contain at least one letter.
  if (!/[a-z]/i.test(trimmed)) return false
  // A full sentence is a parse failure, not a company.
  if (trimmed.split(/\s+/).length > 6) return false
  // Every word being a stop word means we matched prose.
  if (trimmed.split(/\s+/).every((word) => NON_COMPANY_WORDS.has(word.toLowerCase()))) return false

  return true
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

/**
 * Phrases that introduce each kind of date.
 *
 * These exist so the three date fields resolve independently. They used to
 * share a single "first date anywhere in the email" search, which meant an
 * application's applied date, deadline and interview date always came out
 * identical — and every imported row carried a deadline it never had.
 */
const APPLIED_DATE_KEYWORDS = [
  "applied on",
  "applying on",
  "received your application on",
  "application received on",
  "application was received on",
  "your application on",
  "application on",
  "submitted on",
  "date of application",
  "you applied",
  "applied",
]

const DEADLINE_KEYWORDS = [
  "deadline",
  "due by",
  "due on",
  "due date",
  "apply by",
  "submit by",
  "complete by",
  "completed by",
  "respond by",
  "reply by",
  "expires on",
  "expires",
  "last date",
  "closing date",
  "closes on",
  "valid until",
  "valid till",
  "no later than",
]

const INTERVIEW_DATE_KEYWORDS = [
  "interview is scheduled",
  "interview will be",
  "interview on",
  "interview date",
  "scheduled for",
  "scheduled on",
  "phone screen",
  "video interview",
  "onsite",
  "meeting on",
  "call on",
]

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

/** Words that can trail a captured role but are never part of its title. */
const ROLE_TRAILING_WORDS = new Set([
  "received", "invitation", "application", "offer", "assessment", "scheduled",
  "joined", "join", "interview", "screening", "stage", "for", "to", "from",
  "with", "at", "via", "please", "has", "have", "had", "been", "is", "was",
  "were", "will", "be", "and", "the", "a", "an", "on", "in", "of", "your",
  "our", "we", "you", "it", "that", "this", "successfully", "now", "today",
])

/**
 * Trims trailing filler off a captured role.
 *
 * The old single-word regex left titles like "Backend Engineer has been",
 * because it stripped one word at most and "been" was not in its list.
 */
function trimRoleTail(value: string): string {
  const words = value.split(/\s+/)
  while (words.length > 1 && ROLE_TRAILING_WORDS.has(words[words.length - 1].toLowerCase())) {
    words.pop()
  }
  return words.join(" ")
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
      const candidate = trimRoleTail(
        match[1].trim().split(/\s+and\s+/i)[0].split(/\s+/).slice(0, 8).join(" "),
      )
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

/** Warn once per process rather than once per email. */
let warnedAboutMissingKey = false

type FailureKind = "quota" | "auth" | "model" | "transient" | "unknown"

/** Turns an API error into something a person can act on. */
function explainGeminiFailure(status: number, body: string): { kind: FailureKind; message: string } {
  // Quota is checked first: a 429 body also mentions the model and the API,
  // which used to make it look like a model problem.
  if (status === 429 || body.includes("exceeded your current quota") || body.includes("RESOURCE_EXHAUSTED")) {
    return {
      kind: "quota",
      message:
        "Gemini quota exhausted for this key. The free tier allows only a few requests per minute and a limited number per day — wait for it to reset, or enable billing on the key's project.",
    }
  }
  if (status === 404 || body.includes("is not found") || body.includes("is not supported")) {
    return {
      kind: "model",
      message: `Gemini does not offer the model "${GEMINI_MODEL}" to this key. Run \`npm run models:list\` and set GEMINI_MODEL in .env.local to one of the listed models.`,
    }
  }
  if (status === 400 && body.includes("API key not valid")) {
    return {
      kind: "auth",
      message: "Gemini rejected the API key. Check GEMINI_API_KEY in .env.local, and that the key has not been revoked.",
    }
  }
  if (status === 401 || status === 403) {
    return {
      kind: "auth",
      message:
        "Gemini refused the API key (unauthorised). Check that the key is active and the Generative Language API is enabled for its project.",
    }
  }
  if (status >= 500) {
    return { kind: "transient", message: "Gemini is temporarily unavailable. Try scanning again shortly." }
  }
  return { kind: "unknown", message: `Gemini request failed with ${status}.` }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function callGemini(prompt: string): Promise<GeminiParseResponse | null> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    if (!warnedAboutMissingKey) {
      warnedAboutMissingKey = true
      console.warn(
        "[parser] GEMINI_API_KEY is not set. Falling back to the keyword parser, " +
          "which is far more conservative and will miss most applications. " +
          "Add the key to .env.local and restart to enable AI parsing.",
      )
    }
    return null
  }

  // Quota and auth failures do not recover mid-scan. Once one is seen, stop
  // asking: continuing just burns the remaining allowance and slows the scan.
  if (aiCallsHalted()) return null

  for (let attempt = 0; attempt <= PARSER_RETRY_ATTEMPTS; attempt += 1) {
    recordAttempt()

    let response: Response
    try {
      response = await fetch(GEMINI_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Must be a header, not a ?key= query parameter. AI Studio now issues
          // "auth keys" (the AQ. prefix) bound to a service account, and those
          // are rejected on the query parameter. The older AIza standard keys
          // accepted both, which is why the query form worked for years and
          // then silently stopped for any newly created key.
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      })
    } catch (error) {
      // A network failure is indistinguishable from "no matches" unless recorded.
      recordFailure("Could not reach Gemini. Check your network connection.")
      console.error("[parser] Gemini request threw", error)
      return null
    }

    if (response.ok) {
      recordSuccess()
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      return extractJson(data.candidates?.[0]?.content?.parts?.[0]?.text ?? "")
    }

    const detail = await response.text().catch(() => "")
    const { kind, message } = explainGeminiFailure(response.status, detail)

    // Auth and model problems are settled: every later call fails the same way.
    if (kind === "auth" || kind === "model") {
      haltAiCalls(message)
      console.error(`[parser] ${message}`)
      return null
    }

    const lastAttempt = attempt === PARSER_RETRY_ATTEMPTS
    if ((kind === "quota" || kind === "transient") && !lastAttempt) {
      // Back off and try once more; a per-minute limit clears quickly.
      await sleep(PARSER_RETRY_BACKOFF_MS * (attempt + 1))
      continue
    }

    if (kind === "quota") {
      // Still limited after backing off, so the allowance is genuinely spent.
      haltAiCalls(message)
    } else {
      recordFailure(message)
    }

    console.error(`[parser] ${message}`)
    return null
  }

  return null
}

function buildCandidate(email: EmailMessage, payload: GeminiParseResponse): ParsedApplication | null {
  const classification = normalizeClassification(payload.classification ?? null)
  if (!classification) {
    return null
  }

  const text = `${email.subject}\n${email.snippet}\n${email.body}`

  const company = sanitizeString(payload.company)
  const role = sanitizeString(payload.role)
  const confidence = typeof payload.confidence === "number" ? payload.confidence : 0
  // Normalised here so the import preview shows exactly what gets saved.
  const platform = resolvePlatform(sanitizeString(payload.platform) ?? inferPlatform(text), classification)
  const status = toApplicationStatus(sanitizeString(payload.status) ?? classifyStatus(classification))

  // Each date resolves from its own context, then falls back to the send date
  // for "applied" only. A missing deadline stays missing rather than borrowing
  // whatever date happened to appear first.
  const appliedDate =
    normalizeToIsoDate(payload.appliedDate) ??
    findLabelledDate(text, APPLIED_DATE_KEYWORDS) ??
    emailDateToIso(email.date)
  const deadline = normalizeToIsoDate(payload.deadline) ?? findLabelledDate(text, DEADLINE_KEYWORDS)
  const interviewDate =
    normalizeToIsoDate(payload.interviewDate) ?? findLabelledDate(text, INTERVIEW_DATE_KEYWORDS)

  const location = sanitizeString(payload.location)
  const salary = sanitizeString(payload.salary)
  const recruiterEmail = sanitizeString(payload.recruiterEmail) ?? inferRecruiterEmail(text)
  const recruiterName = sanitizeString(payload.recruiterName) ?? inferRecruiterName(email.from)
  const jobUrl = sanitizeString(payload.jobUrl) ?? inferUrl(text)
  const notes = sanitizeString(payload.notes) ?? `${classification} parsed from email.`

  if (!isMeaningfulCompany(company) || !role || !isMeaningfulRole(role) || confidence < MIN_CONFIDENCE) {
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

  if (PARSER_NON_JOB_SIGNALS.some((signal) => normalized.includes(signal))) {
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
  const confidence = Math.min(0.99, PARSER_FALLBACK_CONFIDENCE + (company ? 0.08 : 0) + (role ? 0.08 : 0) + (platform ? 0.04 : 0) + (inferUrl(text) ? 0.05 : 0))

  if (!isMeaningfulCompany(company) || !role || !isMeaningfulRole(role) || confidence < MIN_CONFIDENCE) {
    return null
  }

  const heuristicClassification = classification[1] as ParsedClassification

  return {
    company,
    role,
    platform: resolvePlatform(platform, heuristicClassification),
    status: toApplicationStatus(classifyStatus(heuristicClassification)),
    location: undefined,
    salary: undefined,
    appliedDate: findLabelledDate(text, APPLIED_DATE_KEYWORDS) ?? emailDateToIso(email.date),
    interviewDate: findLabelledDate(text, INTERVIEW_DATE_KEYWORDS),
    deadline: findLabelledDate(text, DEADLINE_KEYWORDS),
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

/** Which route produced the result, or which route failed last. */
export type ParseStage = "detailed" | "simplified" | "heuristic" | "discarded"

export type ParseOutcome = {
  candidate: ParsedApplication | null
  stage: ParseStage
  reason: string
  /** True when Gemini returned something, false when the fallback ran. */
  usedAi: boolean
}

/**
 * Parses an email and explains the decision.
 *
 * Callers that only need the result use `parseWithGemini`. The diagnostic
 * script uses this so a scan can be audited email by email instead of
 * inferring from a count.
 */
/**
 * Rejects mail that is obviously not about the user's own application, before
 * any AI call is made.
 *
 * A scan of fifty messages was spending roughly a hundred requests, and most
 * went on LinkedIn job alerts ("20 more new jobs"), newsletters and profile
 * notifications. Those can be recognised for free, and skipping them is what
 * keeps a scan inside a free-tier quota.
 */
const NEVER_AN_APPLICATION = [
  /\band \d+ more new jobs\b/i,
  /\bnew jobs?\b.*\bposted on\b/i,
  /\breacted to this post\b/i,
  /\bviewed your profile\b/i,
  /\bprofessionals viewed\b/i,
  /\bis popular in your network\b/i,
  /\badd [A-Z][a-z]+ [A-Z]?/,
  /\bwant to connect\b/i,
  /\binvitation\b.*\bto connect\b/i,
  /\bthanks for being a valued member\b/i,
  /\bnewsletter\b/i,
  /\bunsubscribe\b.*\bpreferences\b/i,
  /\bexclusive offer\b/i,
  /\benroll for\b/i,
  /\bwebinar\b/i,
  /\bcertificate \+ lor\b/i,
  /\bis hiring\b/i,
  /\bjob opportunities at\b/i,
  /\bnew job opportunities\b/i,
  /\bhiring through a coding challenge\b/i,
  /\bview .* jobs and your next steps\b/i,
]

function isObviouslyNotAnApplication(email: EmailMessage): boolean {
  const subject = email.subject ?? ""
  if (NEVER_AN_APPLICATION.some((pattern) => pattern.test(subject))) return true

  // Job-alert digests list many roles at once; a real application names one.
  if (/\band \d+ more\b/i.test(subject)) return true

  return false
}

export async function parseEmailWithDiagnostics(email: EmailMessage): Promise<ParseOutcome> {
  if (isObviouslyNotAnApplication(email)) {
    return {
      candidate: null,
      stage: "discarded",
      reason: "job alert, newsletter or network notification (skipped before AI)",
      usedAi: false,
    }
  }

  const detailedPayload = await callGemini(buildPrompt(DETAILED_PROMPT, email))
  const detailedCandidate = buildCandidate(email, detailedPayload ?? {})

  if (detailedCandidate) {
    logParseOutcome(email, { candidate: detailedCandidate, classification: normalizeClassification(detailedPayload?.classification ?? null), reason: "accepted" }, "detailed")
    return { candidate: detailedCandidate, stage: "detailed", reason: "accepted", usedAi: true }
  }

  // Only retry when the model actually answered and the answer was weak.
  // Retrying after a quota or auth failure just doubles the wasted requests.
  const simplifiedPayload = detailedPayload !== null ? await callGemini(buildPrompt(SIMPLIFIED_PROMPT, email)) : null
  const simplifiedCandidate = buildCandidate(email, simplifiedPayload ?? {})

  if (simplifiedCandidate) {
    logParseOutcome(email, { candidate: simplifiedCandidate, classification: normalizeClassification(simplifiedPayload?.classification ?? null), reason: "accepted-after-simplified-retry" }, "simplified")
    return {
      candidate: simplifiedCandidate,
      stage: "simplified",
      reason: "accepted after simplified retry",
      usedAi: true,
    }
  }

  const heuristicCandidate = buildHeuristicCandidate(email)
  if (heuristicCandidate) {
    logParseOutcome(email, { candidate: heuristicCandidate, classification: normalizeClassification(null), reason: "accepted-with-heuristic-fallback" }, "heuristic")
    return {
      candidate: heuristicCandidate,
      stage: "heuristic",
      reason: "accepted by keyword fallback",
      usedAi: false,
    }
  }

  // Separating these matters: "the AI said this isn't a job email" and "the AI
  // never answered" look identical in the result but mean opposite things.
  const aiAnswered = detailedPayload !== null || simplifiedPayload !== null
  const reason = !aiAnswered
    ? "no AI response, and no keyword match"
    : detailedPayload?.classification
      ? "AI classified it but company/role were missing or confidence was too low"
      : "AI judged it not job-related"

  logParseOutcome(email, { candidate: null, classification: null, reason }, "discarded")
  return { candidate: null, stage: "discarded", reason, usedAi: aiAnswered }
}

export async function parseWithGemini(email: EmailMessage): Promise<ParsedApplication | null> {
  const { candidate } = await parseEmailWithDiagnostics(email)
  return candidate
}

export default parseWithGemini

