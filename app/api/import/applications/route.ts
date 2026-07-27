import { NextResponse } from "next/server"
import { auth } from "@server/auth/config"
import { importService } from "@server/import/service"
import { importRequestSchema } from "@server/import/schema"
import type { ParsedApplication } from "@shared/import-types"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 })
  }

  // Everything past this point is validated and coerced: dates are real
  // calendar dates, statuses and platforms sit inside the app's enums, and
  // free text is length-capped.
  const parsed = importRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 },
    )
  }

  try {
    const imported = await importService.importApplications(
      session.user.id,
      parsed.data.applications as ParsedApplication[],
    )
    const skipped = parsed.data.applications.length - imported

    return NextResponse.json({ imported, skipped })
  } catch (error) {
    console.error("Import failed", error)
    return NextResponse.json({ error: "Import failed" }, { status: 500 })
  }
}
