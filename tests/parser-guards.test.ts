import { parseWithGemini } from "../src/server/import/ai/gemini"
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
