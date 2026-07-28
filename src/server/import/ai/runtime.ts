/**
 * Records what actually happened during a parse run.
 *
 * Having a key set is not the same as the key working. A present but rejected
 * key produced exactly the same outcome as no key at all — every call returned
 * null and the pipeline fell back to keyword matching — with nothing in the UI
 * to distinguish the two. This makes the difference observable.
 */

export type ParserRun = {
  keyPresent: boolean
  attempted: number
  succeeded: number
  /** Set when the API rejected us, e.g. a bad key or an exhausted quota. */
  failure?: string
  /** Set once we stop calling Gemini for the rest of this run. */
  haltedReason?: string
}

let run: ParserRun = { keyPresent: false, attempted: 0, succeeded: 0 }

export function resetParserRun(keyPresent: boolean): void {
  run = { keyPresent, attempted: 0, succeeded: 0 }
}

export function recordAttempt(): void {
  run.attempted += 1
}

export function recordSuccess(): void {
  run.succeeded += 1
}

export function recordFailure(message: string): void {
  // Prefer a failure that names a cause over a generic one. Quota and auth
  // errors are the ones worth reporting; a stray 500 mid-run is not.
  if (!run.failure || (run.haltedReason && run.failure !== run.haltedReason)) {
    run.failure = message
  }
}

/**
 * Stops further Gemini calls for the rest of this run.
 *
 * Quota and authentication failures never fix themselves mid-scan. Without
 * this, a scan of fifty emails kept firing roughly a hundred doomed requests,
 * taking twenty seconds and pushing the account further past its limit.
 */
export function haltAiCalls(reason: string): void {
  run.haltedReason ??= reason
  run.failure = reason
}

export function aiCallsHalted(): boolean {
  return run.haltedReason !== undefined
}

export function getParserRun(): ParserRun {
  return { ...run }
}

/** True only when the AI actually returned something we could use. */
export function aiActuallyRan(): boolean {
  return run.succeeded > 0
}

/** A short, human explanation of why the AI did not run. */
export function describeParserFailure(): string | undefined {
  if (!run.keyPresent) {
    return "No GEMINI_API_KEY is set, so only obvious keyword matches were found."
  }
  if (run.haltedReason && run.succeeded === 0) {
    return run.haltedReason
  }
  if (run.haltedReason) {
    // Partial success: some emails got the AI, the rest fell back.
    return `${run.haltedReason} The first ${run.succeeded} email${run.succeeded === 1 ? "" : "s"} used the AI; the rest fell back to keyword matching.`
  }
  if (run.attempted > 0 && run.succeeded === 0) {
    return (
      run.failure ??
      "Gemini did not return a usable response, so only obvious keyword matches were found."
    )
  }
  return undefined
}
