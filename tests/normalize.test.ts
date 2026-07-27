import { applicationPlatforms, applicationStatuses } from "../src/shared/application-schema"
import { resolvePlatform, toApplicationPlatform, toApplicationStatus } from "../src/server/import/normalize"
import { check, suite } from "./harness"

suite("status normalisation", () => {
  // These are the values the parser emits. Before normalisation the schema
  // rejected several of them and the edit dialog refused to save.
  check("recruiter outreach", toApplicationStatus("Recruiter Outreach"), "Recruiter Outreach")
  check("job application", toApplicationStatus("Job Application"), "Applied")
  check("referral becomes applied", toApplicationStatus("Referral"), "Applied")
  check("oa", toApplicationStatus("OA"), "OA")
  check("rejection", toApplicationStatus("Rejection"), "Rejected")
  check("offer", toApplicationStatus("Offer"), "Offer")
  check("interview", toApplicationStatus("Interview"), "Interview")
  check("phrase containing a stage", toApplicationStatus("Interview Invitation"), "Interview")
  check("unknown falls back", toApplicationStatus("asdfgh"), "Applied")
  check("undefined falls back", toApplicationStatus(undefined), "Applied")
  check("case insensitive", toApplicationStatus("rEjEcTeD"), "Rejected")
})

suite("platform normalisation", () => {
  check("company site", toApplicationPlatform("Company site"), "Career Page")
  check("greenhouse", toApplicationPlatform("Greenhouse"), "Career Page")
  check("lever", toApplicationPlatform("Lever"), "Career Page")
  check("ashby", toApplicationPlatform("Ashby"), "Career Page")
  check("wellfound", toApplicationPlatform("Wellfound"), "Other")
  check("linkedin", toApplicationPlatform("LinkedIn"), "LinkedIn")
  check("unstop", toApplicationPlatform("Unstop"), "Unstop")
  check("naukri", toApplicationPlatform("Naukri"), "Naukri")
  check("unknown falls back", toApplicationPlatform("zzz"), "Other")
  check("suffix tolerated", toApplicationPlatform("Greenhouse ATS"), "Career Page")
})

suite("referral provenance", () => {
  // A referral says how you reached the company, not where you are in the
  // pipeline, so it belongs on the platform.
  check("referral wins", resolvePlatform("Company site", "Referral"), "Referral")
  check("otherwise untouched", resolvePlatform("LinkedIn", "Interview"), "LinkedIn")
})

suite("every output is schema valid", () => {
  const statusInputs = ["Job Application", "OA", "Interview", "Rejection", "Offer", "Recruiter Outreach", "Referral", "garbage", undefined]
  const platformInputs = ["LinkedIn", "Greenhouse", "Lever", "Workday", "Unstop", "Superset", "Ashby", "Company site", "Indeed", "Wellfound", "zzz", undefined]

  check(
    "statuses",
    statusInputs.every((value) => (applicationStatuses as readonly string[]).includes(toApplicationStatus(value))),
    true,
  )
  check(
    "platforms",
    platformInputs.every((value) => (applicationPlatforms as readonly string[]).includes(toApplicationPlatform(value))),
    true,
  )
})
