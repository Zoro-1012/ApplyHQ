"use server"

import { revalidatePath } from "next/cache"
import { applicationSchema, type ApplicationFormValues } from "@/lib/application-schema"
import { prisma } from "@/lib/prisma"

type ActionResult = { error?: string }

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

export async function createApplication(values: ApplicationFormValues): Promise<ActionResult> {
  const result = validate(values)
  if ("error" in result) return result
  try {
    await prisma.application.create({ data: databaseValues(result.data) })
    revalidatePath("/")
    revalidatePath("/applications")
    return {}
  } catch {
    return { error: "We couldn’t create this application. Please try again." }
  }
}

export async function updateApplication(id: string, values: ApplicationFormValues): Promise<ActionResult> {
  const result = validate(values)
  if ("error" in result) return result
  try {
    await prisma.application.update({ where: { id }, data: databaseValues(result.data) })
    revalidatePath("/")
    revalidatePath("/applications")
    return {}
  } catch {
    return { error: "We couldn’t update this application. Please try again." }
  }
}

export async function deleteApplication(id: string): Promise<ActionResult> {
  try {
    await prisma.application.delete({ where: { id } })
    revalidatePath("/")
    revalidatePath("/applications")
    return {}
  } catch {
    return { error: "We couldn’t delete this application. Please try again." }
  }
}
