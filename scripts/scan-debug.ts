/**
 * Dry-run scan of the connected Gmail account.
 *
 * Reads real messages, runs the real parser, writes nothing to the database.
 * Answers the question a count cannot: for each email, did the parser see a
 * job application, and if it said no, why?
 *
 *   npm run scan:debug              # 50 messages
 *   npm run scan:debug -- --limit=100
 *   npm run scan:debug -- --limit=50 --all
 *
 * By default only likely job mail is fetched, using a Gmail search query. Pass
 * --all to scan the most recent messages regardless of content, which is what
 * the app used to do and is the honest way to measure how noisy the inbox is.
 *
 * Writes scan-report.md next to the project root. That file contains email
 * subjects and senders, so treat it as private.
 */

import "./alias"

import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

// Load env the way Next would; a plain node process does not do this for us.
for (const file of [".env", ".env.local"]) {
  try {
    const contents = readFileSync(path.resolve(process.cwd(), file), "utf8")
    for (const line of contents.split("\n")) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue
      const eq = trimmed.indexOf("=")
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "")
      // .env.local wins, matching Next's precedence.
      if (value) process.env[key] = value
    }
  } catch {
    // Missing file is fine.
  }
}

import { PrismaClient } from "@prisma/client"

import { parseEmailWithDiagnostics, type ParseStage } from "../src/server/import/ai/gemini"
import { JOB_MAIL_QUERY, fetchGmailMessages } from "../src/server/integrations/gmail/service"
import { PARSER_CONCURRENCY, GEMINI_MODEL } from "../src/server/import/constants"
import { aiActuallyRan, describeParserFailure, getParserRun, resetParserRun } from "../src/server/import/ai/runtime"
import type { EmailMessage } from "../src/shared/import-types"

const prisma = new PrismaClient()

function arg(name: string, fallback: string): string {
  const match = process.argv.find((value) => value.startsWith(`--${name}=`))
  return match ? match.split("=")[1] : fallback
}

const limit = Number(arg("limit", "50"))
const scanAll = process.argv.includes("--all")

function shorten(value: string, width: number): string {
  const clean = value.replace(/\s+/g, " ").trim()
  return clean.length > width ? `${clean.slice(0, width - 1)}…` : clean
}

function senderDomain(from: string): string {
  return from.match(/@([a-z0-9.-]+)/i)?.[1] ?? from.replace(/[<>]/g, "").slice(0, 24)
}

async function mapWithConcurrency<T, R>(items: T[], size: number, worker: (item: T) => Promise<R>) {
  const results = new Array<R>(items.length)
  let cursor = 0
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      for (;;) {
        const index = cursor++
        if (index >= items.length) return
        results[index] = await worker(items[index])
      }
    }),
  )
  return results
}

async function main() {
  const account = await prisma.account.findFirst({
    where: { provider: "google" },
    select: { access_token: true, refresh_token: true, expires_at: true, scope: true },
  })

  if (!account) {
    console.error("No Google account connected. Sign in at /settings first.")
    process.exit(1)
  }
  if (!account.scope?.includes("gmail.readonly")) {
    console.error("The connected Google account has no gmail.readonly scope. Reconnect at /settings.")
    process.exit(1)
  }

  console.log(`\nApplyHQ scan diagnostic`)
  console.log(`  messages requested : ${limit}`)
  console.log(`  filter             : ${scanAll ? "none (most recent mail)" : "job-related search"}`)
  console.log(`  gemini key         : ${process.env.GEMINI_API_KEY ? "set" : "MISSING"}`)
  console.log(`  gemini model       : ${GEMINI_MODEL}\n`)

  const messages = await fetchGmailMessages(
    {
      accessToken: account.access_token ?? "",
      refreshToken: account.refresh_token,
      expiresAt: account.expires_at ? account.expires_at * 1000 : null,
    },
    { limit, query: scanAll ? "-in:spam -in:trash" : JOB_MAIL_QUERY },
  )

  console.log(`Fetched ${messages.length} messages. Parsing…\n`)

  const emails: EmailMessage[] = messages.map((message) => ({
    id: message.id,
    threadId: message.threadId,
    provider: "gmail",
    subject: message.subject,
    from: message.sender,
    date: message.date,
    snippet: message.snippet,
    body: message.body,
  }))

  resetParserRun(Boolean(process.env.GEMINI_API_KEY))
  const outcomes = await mapWithConcurrency(emails, PARSER_CONCURRENCY, async (email) => ({
    email,
    outcome: await parseEmailWithDiagnostics(email),
  }))

  const accepted = outcomes.filter((entry) => entry.outcome.candidate)
  const rejected = outcomes.filter((entry) => !entry.outcome.candidate)
  const byStage = (stage: ParseStage) => outcomes.filter((entry) => entry.outcome.stage === stage).length

  const rows: string[] = []
  rows.push("| # | From | Subject | Verdict | Company | Role | Conf |")
  rows.push("|---|------|---------|---------|---------|------|------|")

  outcomes.forEach(({ email, outcome }, index) => {
    const verdict = outcome.candidate ? `kept (${outcome.stage})` : "discarded"
    const company = outcome.candidate?.company ?? "—"
    const role = outcome.candidate?.role ?? "—"
    const confidence = outcome.candidate ? outcome.candidate.confidenceScore.toFixed(2) : "—"
    rows.push(
      `| ${index + 1} | ${shorten(senderDomain(email.from), 24)} | ${shorten(email.subject || "(no subject)", 60).replace(/\|/g, "/")} | ${verdict} | ${shorten(company, 24)} | ${shorten(role, 30)} | ${confidence} |`,
    )
  })

  const reasons = new Map<string, number>()
  for (const { outcome } of rejected) {
    reasons.set(outcome.reason, (reasons.get(outcome.reason) ?? 0) + 1)
  }

  const run = getParserRun()
  const summary = [
    `# ApplyHQ scan report`,
    ``,
    `- Generated: ${new Date().toISOString()}`,
    `- Messages fetched: **${emails.length}** (${scanAll ? "most recent mail" : "job-related search"})`,
    `- Kept as applications: **${accepted.length}**`,
    `- Discarded: **${rejected.length}**`,
    ``,
    `## Parser`,
    ``,
    `- Gemini key present: ${run.keyPresent ? "yes" : "**no**"}`,
    `- Gemini model: \`${GEMINI_MODEL}\``,
    `- API calls attempted: ${run.attempted}, succeeded: ${run.succeeded}`,
    `- AI actually ran: ${aiActuallyRan() ? "**yes**" : "**no**"}`,
    run.failure ? `- First failure: ${run.failure}` : ``,
    describeParserFailure() ? `- Diagnosis: ${describeParserFailure()}` : ``,
    ``,
    `Accepted by route: detailed AI ${byStage("detailed")}, simplified AI ${byStage("simplified")}, keyword fallback ${byStage("heuristic")}.`,
    ``,
    `## Why messages were discarded`,
    ``,
    ...[...reasons.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([reason, count]) => `- ${count} × ${reason}`),
    ``,
    `## Every message`,
    ``,
    ...rows,
    ``,
  ]
    .filter((line) => line !== ``)
    .join("\n")

  const reportPath = path.resolve(process.cwd(), "scan-report.md")
  writeFileSync(reportPath, `${summary}\n`)

  // Console summary, so the terminal alone is useful.
  console.log(rows.slice(0, 2).join("\n"))
  console.log(rows.slice(2, 32).join("\n"))
  if (rows.length > 32) console.log(`… ${rows.length - 32} more rows in the report`)

  console.log(`\n─────────────────────────────────────────────`)
  console.log(`  fetched   ${emails.length}`)
  console.log(`  kept      ${accepted.length}`)
  console.log(`  discarded ${rejected.length}`)
  console.log(`  AI ran    ${aiActuallyRan() ? "yes" : "NO — keyword fallback only"}`)
  if (run.failure) console.log(`  failure   ${run.failure}`)
  console.log(`─────────────────────────────────────────────`)
  console.log(`\nFull report written to scan-report.md`)
  console.log(`Nothing was saved to the database.\n`)

  await prisma.$disconnect()
}

main().catch(async (error) => {
  const message = error instanceof Error ? error.message : String(error)

  // invalid_grant on its own tells the user nothing actionable.
  if (message.includes("invalid_grant") || message.includes("Token has been expired")) {
    console.error(`\nScan failed: the stored Google token is no longer valid.`)
    console.error(`\nThe refresh token was revoked or has expired, so Gmail cannot be read.`)
    console.error(`Fix it by reconnecting:`)
    console.error(`  1. npm run dev`)
    console.error(`  2. open http://localhost:3000/settings`)
    console.error(`  3. click "Reconnect Google" and approve Gmail access`)
    console.error(`  4. run this scan again\n`)
  } else {
    console.error("\nScan failed:", message, "\n")
  }

  await prisma.$disconnect()
  process.exit(1)
})
