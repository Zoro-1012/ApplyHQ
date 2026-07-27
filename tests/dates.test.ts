import {
  emailDateToIso,
  findFirstDate,
  findLabelledDate,
  isValidIsoDate,
  isoDateToDate,
  normalizeToIsoDate,
} from "../lib/import/dates"
import { check, suite } from "./harness"

suite("date extraction", () => {
  // The original bug: this returned the month name "July", which then became
  // an Invalid Date and failed the entire import.
  check("month name form", findFirstDate("Your interview is scheduled for July 14, 2026 at 2pm"), "2026-07-14")
  check("iso", findFirstDate("Apply by 2026-08-01 please"), "2026-08-01")
  check("slashes", findFirstDate("due 2026/08/01"), "2026-08-01")
  check("day first", findFirstDate("on 14 July 2026"), "2026-07-14")
  check("ordinal", findFirstDate("the 3rd of August, 2026"), "2026-08-03")
  check("abbreviated", findFirstDate("Jul 4 2026"), "2026-07-04")
  check("sept variant", findFirstDate("Sept 9, 2026"), "2026-09-09")
  check("dd/mm/yyyy", findFirstDate("submit by 25/12/2026"), "2026-12-25")
  check("mm/dd/yyyy disambiguated", findFirstDate("submit by 12/25/2026"), "2026-12-25")
  check("impossible date rejected", findFirstDate("Feb 30, 2026"), undefined)
  check("implausible year rejected", findFirstDate("1999-01-01"), undefined)
  check("no date", findFirstDate("no dates here at all"), undefined)
})

suite("labelled dates", () => {
  // Each field must resolve from its own context. These three used to share
  // one "first date in the email" search and so always agreed.
  const email =
    "Thanks for applying on July 1, 2026. Your online assessment is due by July 20, 2026. " +
    "If you pass, the interview will be scheduled for August 5, 2026."

  check("deadline", findLabelledDate(email, ["due by", "deadline"]), "2026-07-20")
  check("interview", findLabelledDate(email, ["interview will be", "interview"]), "2026-08-05")
  check("applied", findLabelledDate(email, ["applying on", "applied on"]), "2026-07-01")
  check("absent label", findLabelledDate(email, ["offer expires"]), undefined)
})

suite("normalisation", () => {
  check("timestamp", normalizeToIsoDate("2026-07-14T09:00:00Z"), "2026-07-14")
  check("garbage", normalizeToIsoDate("July"), undefined)
  check("null", normalizeToIsoDate(null), undefined)
  check("embedded", normalizeToIsoDate("around Aug 9, 2026"), "2026-08-09")
  check("rfc 2822 header", emailDateToIso("Mon, 14 Jul 2026 09:32:11 +0530"), "2026-07-14")
  check("unparseable header", emailDateToIso("not a date"), undefined)
  check("valid iso", isValidIsoDate("2026-07-14"), true)
  check("invalid calendar date", isValidIsoDate("2026-02-30"), false)
})

suite("prisma safety", () => {
  // Nothing here may ever produce an Invalid Date.
  check("garbage becomes null", isoDateToDate("July"), null)
  check("undefined becomes null", isoDateToDate(undefined), null)
  check("valid date at midday utc", isoDateToDate("2026-07-14")?.toISOString(), "2026-07-14T12:00:00.000Z")
})
