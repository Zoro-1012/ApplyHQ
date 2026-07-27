import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { importService } from "@/lib/import/service"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const applications = body.applications
    if (!Array.isArray(applications)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    const count = await importService.importApplications(session.user.id, applications)
    return NextResponse.json({ imported: count })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Import failed" }, { status: 500 })
  }
}
