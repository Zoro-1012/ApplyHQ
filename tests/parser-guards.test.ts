import { parseEmailWithDiagnostics, parseWithGemini } from "../src/server/import/ai/gemini"
import type { EmailMessage } from "../src/shared/import-types"
import { check, suiteAsync } from "./harness"

const email = (over: Partial<EmailMessage> = {}): EmailMessage => ({
  id: "m1",
  threadId: "t1",
  provider: "gmail",
  subject: "",
  from: "someone@example.com",
  date: "2026-07-20T10:00:00Z",
  snippet: "",
  body: "",
  ...over,
})

/**
 * These run with no GEMINI_API_KEY set, so they exercise the keyword fallback —
 * the exact path that wrote 100 "Unknown / Unknown" rows. Every subject here
 * was taken from real rows found in the database.
 */
const nonJobMail: Array<[string, EmailMessage]> = [
  ["linkedin connection invite", email({ subject: "Nipurn, add keerti singh", snippet: "Add to your network" })],
  ["google data notice", email({ subject: "You shared some Google Account data with Kickbacks.ai", snippet: "security" })],
  ["challenge reminder", email({ subject: "Only 1 day left! Lock in your Challenge 4 submission", snippet: "submit now" })],
  ["newsletter", email({ subject: "This week's newsletter", snippet: "unsubscribe any time" })],
  ["otp", email({ subject: "Your OTP is 123456", snippet: "one time password" })],
  ["bank statement", email({ subject: "Your bank statement is ready", snippet: "invoice attached" })],
  ["profile view", email({ subject: "Someone viewed your profile", snippet: "viewed your profile" })],
  ["empty message", email({})],
]

suiteAsync("non-job mail is discarded", async () => {
  for (const [label, message] of nonJobMail) {
    const parsed = await parseWithGemini(message)
    check(label, parsed, null)
  }
})

suiteAsync("placeholder values never become a company", async () => {
  // Anything the parser cannot name confidently must be dropped, not saved
  // as a placeholder row.
  for (const subject of [
    "Application received",
    "Your application has been received",
    "Thanks for your interest",
    "Update on your application",
  ]) {
    const parsed = await parseWithGemini(email({ subject, snippet: subject }))
    const named = parsed === null || (parsed.company.toLowerCase() !== "unknown" && parsed.company.toLowerCase() !== "email")
    check(`"${subject}" is not saved as a placeholder`, named, true)
  }
})

/**
 * Real subjects from a live scan. These are the ones that were burning Gemini
 * quota: every one used to cost two API calls before being thrown away.
 */
const noiseFromRealInbox = [
  "developer in Mumbai, Maharashtra: Software Engineer at Quantify Specialty Care and 17 more new jobs",
  "business intern in Pune, Maharashtra: CA Intern at UBS and 20 more new jobs",
  "operations intern in Remote: HR & Recruitment Intern at Jasdeep Pvt Ltd and 20 more new jobs",
  "“Part-time or Internship Full-stack…”: Red Hat - Software Engineering Intern posted on 7/24/26",
  "Ridhi Jolly reacted to this post: I'm pleased to share that I…",
  "17 professionals viewed your profile",
  "Anu Sharma, Software Engineer, is popular in your network",
  "👤 Nipurn, add Ishanvi Saini",
  "I want to connect",
  "Nipurn, thanks for being a valued member",
  "New Job Opportunities at ZS!",
  "Asian Paints is hiring",
  "Don't miss out: Adobe is hiring through a coding challenge",
  "View Zenithbyte jobs and your next steps",
  "🔥 Exclusive offer (expires tomorrow)",
  "Certificate + LOR awaits. Join now!",
  "naukri campus : Last few days to enroll for Quiz",
]

suiteAsync("inbox noise is rejected without an AI call", async () => {
  for (const subject of noiseFromRealInbox) {
    const parsed = await parseEmailWithDiagnostics(email({ subject, snippet: subject }))
    check(`"${subject.slice(0, 45)}…"`, parsed.candidate, null)
    check(`  ↳ no AI call spent`, parsed.usedAi, false)
  }
})

suiteAsync("mail about your own application still reaches the parser", async () => {
  // These must NOT be pre-filtered — they are the ones that matter.
  for (const subject of [
    "Re: Congratulations! Offer for SDE Intern Position at AIOTIQ",
    "Thanks for applying to Google",
    "internship application status",
    "Your application to Stripe for Backend Engineer has been received",
  ]) {
    const parsed = await parseEmailWithDiagnostics(email({ subject, snippet: subject }))
    check(
      `"${subject.slice(0, 45)}…" not pre-filtered`,
      parsed.reason.includes("skipped before AI"),
      false,
    )
  }
})

suiteAsync("a real application still gets through", async () => {
  const parsed = await parseWithGemini(
    email({
      subject: "Your application to Stripe for Backend Engineer has been received",
      from: "Stripe Careers <careers@stripe.com>",
      snippet: "Thanks for applying",
      body: "Thanks for applying to Backend Engineer at Stripe. We received your application on July 1, 2026.",
    }),
  )

  check("parsed", parsed !== null, true)
  check("company", parsed?.company, "Stripe")
  // Used to come out as "Backend Engineer has been".
  check("role has no trailing filler", parsed?.role, "Backend Engineer")
  check("applied date read from the body", parsed?.appliedDate, "2026-07-01")
})
