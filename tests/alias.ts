/**
 * Makes the `@/…` path alias work at runtime.
 *
 * TypeScript resolves the alias at compile time but emits it untouched, so
 * plain Node cannot find those modules. Rather than add a loader dependency
 * just for the tests, this maps the alias onto the compiled output root.
 *
 * Must be imported before any module that uses the alias.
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

function resolveAlias(request: string): string {
  for (const [prefix, target] of aliases) {
    if (request.startsWith(prefix)) {
      return path.join(outputRoot, target, request.slice(prefix.length))
    }
  }
  return request
}

loader._resolveFilename = function (request: string, ...rest: unknown[]) {
  return original.call(this, resolveAlias(request), ...rest)
}
