/**
 * Reports what is and isn't configured.
 *
 * Every one of these was previously a silent failure. A missing GEMINI_API_KEY
 * made `callGemini` return null and the pipeline fell through to the heuristic
 * parser, so imports quietly produced "Unknown / Unknown" rows with nothing
 * anywhere saying the AI had never run. Missing Microsoft credentials sent the
 * user to a Microsoft page that answered `AADSTS900144: client_id missing`.
 */

export type ConfigCheck = {
  key: string
  label: string
  configured: boolean
  /** What breaks while this is missing. */
  impact: string
  /** How to fix it. */
  remedy: string
}

function isSet(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0
}

export function geminiConfigured(): boolean {
  return isSet(process.env.GEMINI_API_KEY)
}

export function googleConfigured(): boolean {
  return isSet(process.env.AUTH_GOOGLE_ID) && isSet(process.env.AUTH_GOOGLE_SECRET)
}

export function microsoftConfigured(): boolean {
  return isSet(process.env.AUTH_MICROSOFT_ID) && isSet(process.env.AUTH_MICROSOFT_SECRET)
}

export function getConfigChecks(): ConfigCheck[] {
  return [
    {
      key: "gemini",
      label: "Gemini API key",
      configured: geminiConfigured(),
      impact:
        "Emails are read by the keyword fallback instead of the AI parser. It is far more conservative and misses most applications.",
      remedy:
        "Add GEMINI_API_KEY to .env.local from aistudio.google.com/apikey, then restart the dev server. Keys beginning \"AQ.\" are the current format.",
    },
    {
      key: "google",
      label: "Google OAuth",
      configured: googleConfigured(),
      impact: "Gmail cannot be connected at all.",
      remedy: "Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from the Google Cloud console.",
    },
    {
      key: "microsoft",
      label: "Microsoft OAuth",
      configured: microsoftConfigured(),
      impact: "Outlook cannot be connected. Signing in fails with AADSTS900144.",
      remedy: "Add AUTH_MICROSOFT_ID and AUTH_MICROSOFT_SECRET from the Azure portal app registration.",
    },
  ]
}

/** Only the problems, for callers that just want to warn. */
export function getConfigProblems(): ConfigCheck[] {
  return getConfigChecks().filter((check) => !check.configured)
}
