"use server"

import { revalidatePath } from "next/cache"

import { auth } from "@server/auth/config"
import { deleteJunkApplications, findJunkApplications } from "@server/import/cleanup"
import { importService } from "@server/import/service"
import { importRequestSchema } from "@server/import/schema"
import type { CombinedImportPreview, ParsedApplication } from "@shared/import-types"

async function requireUserId(): Promise<string> {
  const session = await auth()
  if (!session?.user?.id) {
    throw new Error("Authentication required")
  }
  return session.user.id
}

/** Reads both mailboxes. Triggered by the user, never on page load. */
export async function scanMailboxes(): Promise<CombinedImportPreview> {
  const userId = await requireUserId()
  return importService.scanMailboxes(userId)
}

export async function importApplications(applications: unknown) {
  const userId = await requireUserId()

  // Server actions are a public endpoint like any other, so the payload gets
  // the same validation as the route handler.
  const parsed = importRequestSchema.safeParse({ applications })
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid payload")
  }

  const imported = await importService.importApplications(
    userId,
    parsed.data.applications as ParsedApplication[],
  )

  revalidatePath("/")
  revalidatePath("/applications")
  revalidatePath("/import")

  return imported
}

export async function listJunkApplications() {
  const userId = await requireUserId()
  return findJunkApplications(userId)
}

export async function removeJunkApplications(ids: string[]) {
  const userId = await requireUserId()
  const removed = await deleteJunkApplications(userId, ids)

  revalidatePath("/")
  revalidatePath("/applications")

  return removed
}
