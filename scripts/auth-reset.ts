/**
 * Forgets a stored OAuth connection so the next sign-in links it fresh.
 *
 *   npm run auth:reset              # google
 *   npm run auth:reset -- --provider=azure-ad
 *
 * Use this when a provider's refresh token has been revoked and reconnecting
 * does not clear it. Deleting the Account row means the next sign-in goes
 * through the adapter's linkAccount path, which always writes tokens.
 *
 * Your user, applications and sessions are left alone — only the link to the
 * provider is removed.
 */

import "./alias"

import { readFileSync } from "node:fs"
import path from "node:path"

for (const file of [".env", ".env.local"]) {
  try {
    for (const line of readFileSync(path.resolve(process.cwd(), file), "utf8").split("\n")) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue
      const eq = trimmed.indexOf("=")
      if (eq === -1) continue
      const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "")
      if (value) process.env[trimmed.slice(0, eq).trim()] = value
    }
  } catch {
    // Missing file is fine.
  }
}

import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const providerArg = process.argv.find((value) => value.startsWith("--provider="))
const provider = providerArg ? providerArg.split("=")[1] : "google"

async function main() {
  const accounts = await prisma.account.findMany({
    where: { provider },
    select: { id: true, provider: true, expires_at: true },
  })

  if (!accounts.length) {
    console.log(`\nNo "${provider}" account is stored. Nothing to reset.`)
    console.log(`Sign in at http://localhost:3000/settings to connect one.\n`)
    return
  }

  for (const account of accounts) {
    const when = account.expires_at
      ? new Date(account.expires_at * 1000).toISOString()
      : "unknown"
    console.log(`\nRemoving "${account.provider}" link (token expiry was ${when})`)
  }

  const result = await prisma.account.deleteMany({ where: { provider } })

  console.log(`\nRemoved ${result.count} account link.`)
  console.log(`Your user, sessions and applications were not touched.`)
  console.log(`\nNext: open http://localhost:3000/settings and connect again.\n`)
}

main()
  .catch((error) => {
    console.error("\nReset failed:", error instanceof Error ? error.message : error, "\n")
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
