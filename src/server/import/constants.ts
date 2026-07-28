export const IMPORT_STATUS = {
  connected: "connected",
  idle: "idle",
  notConnected: "not-connected",
  notConfigured: "not-configured",
  reauthRequired: "reauth-required",
  permissionRequired: "permission-required",
  error: "error",
} as const

export const PARSER_CONFIDENCE_THRESHOLD = 0.7
export const PARSER_FALLBACK_CONFIDENCE = 0.72

/** Extra attempts after a rate limit or a transient failure. */
export const PARSER_RETRY_ATTEMPTS = 2
export const PARSER_RETRY_BACKOFF_MS = 2_000

/**
 * How many emails may be parsed at once.
 *
 * The Gemini free tier allows only a handful of requests per minute, and five
 * in parallel exhausted it within seconds. Two is slower but actually
 * completes.
 */
export const PARSER_CONCURRENCY = 2

/** How many messages a single scan reads from each mailbox. */
export const SCAN_MESSAGE_LIMIT = 100

/**
 * Overridable, because model names come and go faster than this file changes.
 * If Gemini answers "model not found", set GEMINI_MODEL in .env.local rather
 * than editing code.
 */
export const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash"
export const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export const PARSER_NON_JOB_SIGNALS = [
  "otp",
  "one time password",
  "bank",
  "invoice",
  "receipt",
  "shopping",
  "newsletter",
  "marketing",
  "security alert",
  "profile view",
  "viewed your profile",
  "password reset",
  "welcome to",
  "unsubscribe",
  "google account data",
] as const

export const APPLICATION_STATUSES = ["Applied", "OA", "Interview", "Offer", "Rejected", "Recruiter Outreach", "Referral"] as const
