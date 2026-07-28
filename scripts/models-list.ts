/**
 * Lists the Gemini models this API key can actually use.
 *
 *   npm run models:list
 *
 * Model names change, and a name that works for one key may not exist for
 * another. Rather than guessing at GEMINI_MODEL, ask.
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

type Model = {
  name?: string
  displayName?: string
  description?: string
  supportedGenerationMethods?: string[]
  inputTokenLimit?: number
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    console.error("\nGEMINI_API_KEY is not set in .env.local.\n")
    process.exit(1)
  }

  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
    headers: { "x-goog-api-key": apiKey },
  })

  if (!response.ok) {
    const body = await response.text().catch(() => "")
    console.error(`\nCould not list models (HTTP ${response.status}).`)
    if (response.status === 429) {
      console.error("The key's quota is exhausted. Wait for it to reset and try again.")
    } else if (response.status === 401 || response.status === 403) {
      console.error("The key was refused. Check it is active and the Generative Language API is enabled.")
    }
    console.error(`\n${body.slice(0, 400)}\n`)
    process.exit(1)
  }

  const data = (await response.json()) as { models?: Model[] }
  const models = data.models ?? []

  // Only models that can answer a generateContent call are useful here.
  const usable = models.filter((model) => model.supportedGenerationMethods?.includes("generateContent"))

  console.log(`\nModels available to this key that support generateContent:\n`)

  for (const model of usable) {
    const id = model.name?.replace(/^models\//, "") ?? "(unnamed)"
    console.log(`  ${id}`)
    if (model.displayName) console.log(`      ${model.displayName}`)
  }

  if (!usable.length) {
    console.log("  (none — the key may not have access to the Gemini API)")
  }

  console.log(`\nCurrent setting: GEMINI_MODEL=${process.env.GEMINI_MODEL || "(unset, defaults to gemini-2.5-flash)"}`)
  console.log(`\nPick a flash model for parsing — it is cheaper and has a higher rate limit.`)
  console.log(`Set it in .env.local, for example:\n`)
  console.log(`  GEMINI_MODEL="${usable[0]?.name?.replace(/^models\//, "") ?? "gemini-2.5-flash"}"\n`)
}

main().catch((error) => {
  console.error("\nFailed:", error instanceof Error ? error.message : error, "\n")
  process.exitCode = 1
})
