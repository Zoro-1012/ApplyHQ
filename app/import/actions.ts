"use server"

import { revalidatePath } from "next/cache"

import { auth } from "@server/auth/config"
import { importService } from "@server/import/service"
import { importRequestSchema } from "@server/import/schema"
import type { ParsedApplication } from "@shared/import-types"

export async function importApplications(applications: unknown) {
  const session = await auth()
  if (!session?.user?.id) {
    throw new Error("Authentication required")
  }

  // Server actions are a public endpoint like any other, so the payload gets
  // the same validation as the route handler.
  const parsed = importRequestSchema.safeParse({ applications })
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid payload")
  }

  const imported = await importService.importApplications(
    session.user.id,
    parsed.data.applications as ParsedApplication[],
  )

  revalidatePath("/")
  revalidatePath("/applications")
  revalidatePath("/import")

  return imported
}
