/**
 * Entry point for `npm test`.
 *
 * Importing a suite runs it, so the order here is the order of the output.
 */

import "./alias"

import "./dates.test"
import "./normalize.test"
import "./import-schema.test"
import "./reminders.test"
import "./html.test"

import { report } from "./harness"

report()
