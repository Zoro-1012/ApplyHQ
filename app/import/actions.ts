"use server"

import { auth } from "@/auth"
import { importService } from "@/lib/import/service"
import type { ParsedApplication } from "@/lib/import/types"

export async function importApplications(applications: ParsedApplication[]) {
  const session = await auth()
  if (!session?.user?.id) {
    throw new Error("Authentication required")
  }

  return importService.importApplications(session.user.id, applications)
}
