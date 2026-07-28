/**
 * Makes the `@server` / `@client` / `@shared` aliases resolve at runtime.
 *
 * TypeScript rewrites them at type level but emits them untouched, so plain
 * Node cannot find those modules. Mirrors tests/alias.ts.
 *
 * Must be imported before anything that uses an alias.
 */

import Module from "module"
import path from "path"

type Resolver = (this: unknown, request: string, ...rest: unknown[]) => string

const loader = Module as unknown as { _resolveFilename: Resolver }
const outputRoot = path.resolve(__dirname, "..")
const original = loader._resolveFilename

/** Mirrors the `paths` entries in tsconfig.json. */
const aliases: Array<[string, string]> = [
  ["@server/", "src/server/"],
  ["@client/", "src/client/"],
  ["@shared/", "src/shared/"],
  ["@/", ""],
]

loader._resolveFilename = function (request: string, ...rest: unknown[]) {
  for (const [prefix, target] of aliases) {
    if (request.startsWith(prefix)) {
      return original.call(this, path.join(outputRoot, target, request.slice(prefix.length)), ...rest)
    }
  }
  return original.call(this, request, ...rest)
}
