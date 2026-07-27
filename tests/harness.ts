/**
 * A tiny assertion harness.
 *
 * The project has no test runner and adding one would pull in a toolchain for
 * what is, so far, a handful of pure functions. These suites compile with the
 * TypeScript already installed and run on plain Node:
 *
 *   npm test
 */

let passed = 0
let failed = 0
const failures: string[] = []

export function check(label: string, actual: unknown, expected: unknown): void {
  const same = JSON.stringify(actual) === JSON.stringify(expected)
  if (same) {
    passed += 1
    return
  }

  failed += 1
  failures.push(`  ${label}\n    expected ${JSON.stringify(expected)}\n    received ${JSON.stringify(actual)}`)
}

export function suite(name: string, body: () => void): void {
  const before = failed
  body()
  const status = failed === before ? "ok" : "FAIL"
  console.log(`${status.padEnd(5)} ${name}`)
}

const pending: Array<() => Promise<void>> = []

/** Registers a suite that needs to await something. Run by `runAsyncSuites`. */
export function suiteAsync(name: string, body: () => Promise<void>): void {
  pending.push(async () => {
    const before = failed
    await body()
    console.log(`${(failed === before ? "ok" : "FAIL").padEnd(5)} ${name}`)
  })
}

export async function runAsyncSuites(): Promise<void> {
  for (const run of pending) await run()
}

export function report(): void {
  if (failures.length) {
    console.log(`\n${failures.length} failure${failures.length === 1 ? "" : "s"}:`)
    for (const failure of failures) console.log(failure)
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed > 0) process.exitCode = 1
}
