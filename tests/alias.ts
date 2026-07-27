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

loader._resolveFilename = function (request: string, ...rest: unknown[]) {
  const resolved = request.startsWith("@/") ? path.join(outputRoot, request.slice(2)) : request
  return original.call(this, resolved, ...rest)
}
