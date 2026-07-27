import { importRequestSchema } from "../src/server/import/schema"
import { check, suite } from "./harness"

const base = {
  company: "Stripe",
  role: "Backend Engineer",
  platform: "LinkedIn",
  status: "Applied",
  confidenceScore: 0.9,
  originalEmailId: "abc",
  emailSubject: "Application received",
  source: "Gmail",
}

const parse = (applications: unknown) => importRequestSchema.safeParse({ applications })

suite("malformed dates are dropped, not fatal", () => {
  // This payload used to reach Prisma and fail the request outright.
  const result = parse([{ ...base, appliedDate: "July", deadline: "not a date" }])
  check("accepted", result.success, true)
  check("appliedDate cleared", result.success && result.data.applications[0].appliedDate, undefined)
  check("deadline cleared", result.success && result.data.applications[0].deadline, undefined)

  const feb30 = parse([{ ...base, deadline: "2026-02-30" }])
  check("impossible calendar date cleared", feb30.success && feb30.data.applications[0].deadline, undefined)

  const timestamp = parse([{ ...base, appliedDate: "2026-07-14T09:00:00Z" }])
  check("timestamp normalised", timestamp.success && timestamp.data.applications[0].appliedDate, "2026-07-14")
})

suite("enums are coerced", () => {
  const result = parse([{ ...base, status: "Recruiter Outreach", platform: "Greenhouse" }])
  check("known status kept", result.success && result.data.applications[0].status, "Recruiter Outreach")
  check("ats mapped", result.success && result.data.applications[0].platform, "Career Page")
})

suite("rejections", () => {
  check("blank company", parse([{ ...base, company: "" }]).success, false)
  check("missing role", parse([{ ...base, role: undefined }]).success, false)
  check("empty batch", parse([]).success, false)
  check("not an array", parse("nope").success, false)
  check("missing key", importRequestSchema.safeParse({}).success, false)
  check("null body", importRequestSchema.safeParse(null).success, false)
  check("oversized batch", parse(Array(501).fill(base)).success, false)
})

suite("free text is bounded", () => {
  const result = parse([{ ...base, notes: "x".repeat(5000) }])
  check("notes capped", result.success && result.data.applications[0].notes?.length, 2000)

  // Stored as inert text; Prisma parameterises the query.
  const injection = parse([{ ...base, company: "'; DROP TABLE Application;--" }])
  check("sql-like string preserved verbatim", injection.success && injection.data.applications[0].company, "'; DROP TABLE Application;--")
})
