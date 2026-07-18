"use server"

import { auth } from "@/auth"
import { importParsedApplications } from "@/lib/import/import"
import type { ParsedApplication } from "@/lib/import/types"

export async function importApplications(applications: ParsedApplication[]) {
  const session = await auth()
  if (!session?.user?.id) {
    throw new Error("Authentication required")
  }

  return importParsedApplications(session.user.id, applications)
}
