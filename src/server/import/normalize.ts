/**
 * Maps parser output onto the enums the rest of the app actually accepts.
 *
 * The parser classifies freely ("Recruiter Outreach", "Greenhouse",
 * "Company site") while `lib/application-schema.ts` validates against a fixed
 * list. Without this translation an imported row rendered with fallback
 * styling, never matched a filter, and threw "Choose a valid status" the
 * moment you opened it in the edit dialog.
 */

import {
  applicationPlatforms,
  applicationStatuses,
  type ApplicationPlatform,
  type ApplicationStatus,
} from "@shared/application-schema"

/** Parser classification -> pipeline stage. */
const STATUS_ALIASES: Record<string, ApplicationStatus> = {
  "job application": "Applied",
  applied: "Applied",
  application: "Applied",
  submitted: "Applied",
  "application received": "Applied",
  // A referral describes how you reached the company, not where you are in
  // the pipeline, so it lands on the platform instead. See asPlatform below.
  referral: "Applied",
  referred: "Applied",
  "resume viewed": "Resume Viewed",
  "profile viewed": "Resume Viewed",
  shortlisted: "Resume Viewed",
  oa: "OA",
  "online assessment": "OA",
  assessment: "OA",
  "coding test": "OA",
  "technical assessment": "OA",
  interview: "Interview",
  "phone screen": "Interview",
  screening: "Interview",
  "technical interview": "Interview",
  "hr round": "HR Round",
  hr: "HR Round",
  "manager round": "Manager Round",
  "hiring manager": "Manager Round",
  offer: "Offer",
  "offer letter": "Offer",
  hired: "Offer",
  rejection: "Rejected",
  rejected: "Rejected",
  declined: "Rejected",
  "not selected": "Rejected",
  ghosted: "Ghosted",
  "no response": "Ghosted",
  withdrawn: "Withdrawn",
  withdrew: "Withdrawn",
  "recruiter outreach": "Recruiter Outreach",
  recruiter: "Recruiter Outreach",
  outreach: "Recruiter Outreach",
  "talent acquisition": "Recruiter Outreach",
  sourced: "Recruiter Outreach",
}

/** Parser platform guess -> supported platform. */
const PLATFORM_ALIASES: Record<string, ApplicationPlatform> = {
  linkedin: "LinkedIn",
  superset: "Superset",
  internshala: "Internshala",
  workday: "Workday",
  indeed: "Indeed",
  naukri: "Naukri",
  unstop: "Unstop",
  referral: "Referral",
  referred: "Referral",
  // Applicant tracking systems are the company's own careers funnel.
  greenhouse: "Career Page",
  lever: "Career Page",
  ashby: "Career Page",
  ashbyhq: "Career Page",
  smartrecruiters: "Career Page",
  icims: "Career Page",
  taleo: "Career Page",
  successfactors: "Career Page",
  "company site": "Career Page",
  "company website": "Career Page",
  "career page": "Career Page",
  "career portal": "Career Page",
  careers: "Career Page",
  wellfound: "Other",
  angellist: "Other",
  glassdoor: "Other",
  monster: "Other",
  hirist: "Other",
  cutshort: "Other",
  instahyre: "Other",
}

function lookup<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  aliases: Record<string, T>,
): T | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined

  const exact = allowed.find((entry) => entry.toLowerCase() === trimmed.toLowerCase())
  if (exact) return exact

  const lowered = trimmed.toLowerCase()
  if (aliases[lowered]) return aliases[lowered]

  // Last resort: the value contains a known alias, e.g. "Greenhouse ATS" or
  // "Interview Invitation".
  const contained = Object.keys(aliases)
    .filter((key) => lowered.includes(key))
    .sort((a, b) => b.length - a.length)[0]

  return contained ? aliases[contained] : undefined
}

/** Coerces any status-ish string to a valid pipeline stage. Defaults to Applied. */
export function toApplicationStatus(value: string | undefined): ApplicationStatus {
  return lookup(value, applicationStatuses, STATUS_ALIASES) ?? "Applied"
}

/** Coerces any platform-ish string to a supported platform. Defaults to Other. */
export function toApplicationPlatform(value: string | undefined): ApplicationPlatform {
  return lookup(value, applicationPlatforms, PLATFORM_ALIASES) ?? "Other"
}

/**
 * Resolves the platform for a parsed application.
 *
 * A referral classification outranks the platform guess, because "referred by
 * a friend" is the meaningful provenance and the pipeline stage is just
 * "Applied".
 */
export function resolvePlatform(
  platform: string | undefined,
  classification: string | undefined,
): ApplicationPlatform {
  const lowered = classification?.trim().toLowerCase()
  if (lowered === "referral" || lowered === "referred") return "Referral"
  return toApplicationPlatform(platform)
}
