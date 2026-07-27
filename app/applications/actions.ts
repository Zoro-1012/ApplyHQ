"use server"

import { revalidatePath } from "next/cache"
import type { Application } from "@prisma/client"
import { auth } from "@server/auth/config"
import {
  applicationSchema,
  applicationStatuses,
  type ApplicationFormValues,
  type ApplicationStatus,
} from "@shared/application-schema"
import { prisma } from "@server/db/client"

export type ApplicationActionResult = { application?: Application; error?: string }

function databaseValues(values: ApplicationFormValues) {
  return {
    company: values.company,
    role: values.role,
    platform: values.platform,
    status: values.status,
    appliedAt: new Date(`${values.appliedAt}T12:00:00`),
    deadline: values.deadline ? new Date(`${values.deadline}T12:00:00`) : null,
    location: values.location || null,
    salary: values.salary || null,
    jobUrl: values.jobUrl || null,
    resumeVersion: values.resumeVersion || null,
    notes: values.notes || null,
  }
}

function validate(values: ApplicationFormValues) {
  const parsed = applicationSchema.safeParse(values)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form fields." }
  return { data: parsed.data }
}

async function requireAuthenticatedUser() {
  const session = await auth()
  if (!session?.user?.id) {
    return { error: "You must be signed in to continue." }
  }
  return { userId: session.user.id }
}

export async function createApplication(values: ApplicationFormValues): Promise<ApplicationActionResult> {
  const authUser = await requireAuthenticatedUser()
  if ("error" in authUser) return authUser
  const result = validate(values)
  if ("error" in result) return result
  try {
    const application = await prisma.application.create({ data: { ...databaseValues(result.data), userId: authUser.userId } })
    revalidatePath("/")
    revalidatePath("/applications")
    return { application }
  } catch {
    return { error: "We couldn’t create this application. Please try again." }
  }
}

export async function updateApplication(id: string, values: ApplicationFormValues): Promise<ApplicationActionResult> {
  const authUser = await requireAuthenticatedUser()
  if ("error" in authUser) return authUser
  const result = validate(values)
  if ("error" in result) return result
  try {
    const application = await prisma.application.update({ where: { id, userId: authUser.userId }, data: databaseValues(result.data) })
    revalidatePath("/")
    revalidatePath("/applications")
    return { application }
  } catch {
    return { error: "We couldn’t update this application. Please try again." }
  }
}

export async function deleteApplication(id: string): Promise<ApplicationActionResult> {
  const authUser = await requireAuthenticatedUser()
  if ("error" in authUser) return authUser
  try {
    await prisma.application.delete({ where: { id, userId: authUser.userId } })
    revalidatePath("/")
    revalidatePath("/applications")
    return {}
  } catch {
    return { error: "We couldn’t delete this application. Please try again." }
  }
}

/**
 * Deletes many applications at once.
 *
 * With a hundred rows on screen the only way to clear them was one dialog at a
 * time. Scoped to the owner, so ids from another account are simply not found.
 */
export async function deleteApplications(ids: string[]): Promise<{ deleted: number; error?: string }> {
  const authUser = await requireAuthenticatedUser()
  if ("error" in authUser) return { deleted: 0, error: authUser.error }
  if (!ids.length) return { deleted: 0 }

  try {
    const result = await prisma.application.deleteMany({
      where: { userId: authUser.userId, id: { in: ids } },
    })
    revalidatePath("/")
    revalidatePath("/applications")
    return { deleted: result.count }
  } catch {
    return { deleted: 0, error: "We couldn’t delete these applications. Please try again." }
  }
}

/** Moves many applications to the same stage. */
export async function updateApplicationsStatus(
  ids: string[],
  status: string,
): Promise<{ updated: number; error?: string }> {
  const authUser = await requireAuthenticatedUser()
  if ("error" in authUser) return { updated: 0, error: authUser.error }
  if (!ids.length) return { updated: 0 }

  if (!applicationStatuses.includes(status as ApplicationStatus)) {
    return { updated: 0, error: "Choose a valid status." }
  }

  try {
    const result = await prisma.application.updateMany({
      where: { userId: authUser.userId, id: { in: ids } },
      data: { status },
    })
    revalidatePath("/")
    revalidatePath("/applications")
    return { updated: result.count }
  } catch {
    return { updated: 0, error: "We couldn’t update these applications. Please try again." }
  }
}

export async function duplicateApplication(id: string): Promise<ApplicationActionResult> {
  const authUser = await requireAuthenticatedUser()
  if ("error" in authUser) return authUser
  try {
    const source = await prisma.application.findFirst({ where: { id, userId: authUser.userId } })
    if (!source) return { error: "This application no longer exists." }
    const application = await prisma.application.create({ data: { userId: authUser.userId, company: source.company, role: source.role, platform: source.platform, status: "Applied", appliedAt: new Date(), deadline: source.deadline, location: source.location, salary: source.salary, jobUrl: source.jobUrl, resumeVersion: source.resumeVersion, notes: source.notes } })
    revalidatePath("/")
    revalidatePath("/applications")
    return { application }
  } catch {
    return { error: "We couldn’t duplicate this application. Please try again." }
  }
}
