/**
 * Entry point for `npm test`.
 *
 * Importing a suite runs it, so the order here is the order of the output.
 * Async suites register themselves and are run afterwards.
 */

import "./alias"

import "./dates.test"
import "./normalize.test"
import "./import-schema.test"
import "./reminders.test"
import "./html.test"
import "./parser-guards.test"

import { report, runAsyncSuites } from "./harness"

runAsyncSuites().then(report)
