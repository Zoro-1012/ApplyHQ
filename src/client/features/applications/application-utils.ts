import type { Application } from "@prisma/client"
import { applicationPlatforms, applicationStatuses, type ApplicationFormValues, type ApplicationPlatform, type ApplicationStatus } from "@shared/application-schema"

export const formatApplicationDate = (date: Date) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(date))
export const companyInitials = (company: string) => company.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()
const validStatus = (value: string): ApplicationStatus => applicationStatuses.includes(value as ApplicationStatus) ? value as ApplicationStatus : "Applied"
const validPlatform = (value: string): ApplicationPlatform => applicationPlatforms.includes(value as ApplicationPlatform) ? value as ApplicationPlatform : "Other"

export function applicationToValues(application?: Application): ApplicationFormValues {
  if (!application) return { company: "", role: "", platform: "LinkedIn", status: "Applied", appliedAt: new Date().toISOString().slice(0, 10), deadline: "", location: "", salary: "", jobUrl: "", resumeVersion: "", notes: "" }
  return { company: application.company, role: application.role, platform: validPlatform(application.platform), status: validStatus(application.status), appliedAt: application.appliedAt.toISOString().slice(0, 10), deadline: application.deadline?.toISOString().slice(0, 10) ?? "", location: application.location ?? "", salary: application.salary ?? "", jobUrl: application.jobUrl ?? "", resumeVersion: application.resumeVersion ?? "", notes: application.notes ?? "" }
}

export function optimisticApplication(values: ApplicationFormValues, id: string, existing?: Application): Application {
  const now = new Date()
  return { id, userId: existing?.userId ?? "", company: values.company, role: values.role, platform: values.platform, status: values.status, appliedAt: new Date(`${values.appliedAt}T12:00:00`), deadline: values.deadline ? new Date(`${values.deadline}T12:00:00`) : null, location: values.location || null, salary: values.salary || null, jobUrl: values.jobUrl || null, resumeVersion: values.resumeVersion || null, notes: values.notes || null, createdAt: existing?.createdAt ?? now, updatedAt: now }
}
