import { z } from "zod"

export const applicationStatuses = ["Recruiter Outreach", "Applied", "Resume Viewed", "OA", "Interview", "HR Round", "Manager Round", "Offer", "Rejected", "Ghosted", "Withdrawn"] as const
export const applicationPlatforms = ["LinkedIn", "Superset", "Internshala", "Workday", "Indeed", "Naukri", "Unstop", "Referral", "Career Page", "Other"] as const

const optionalText = z.string().trim().max(2_000).optional().or(z.literal(""))
const validDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date").refine((value) => !Number.isNaN(new Date(`${value}T12:00:00`).getTime()), "Enter a valid date")

export const applicationSchema = z.object({
  company: z.string().trim().min(1, "Company is required").max(120),
  role: z.string().trim().min(1, "Role is required").max(160),
  platform: z.enum(applicationPlatforms, "Choose a valid platform"),
  status: z.enum(applicationStatuses, "Choose a valid status"),
  appliedAt: validDate,
  deadline: z.union([z.literal(""), validDate]),
  location: optionalText,
  salary: optionalText,
  jobUrl: z.union([z.literal(""), z.string().trim().url("Enter a valid URL")]),
  resumeVersion: optionalText,
  notes: optionalText,
}).refine(({ appliedAt, deadline }) => !deadline || deadline >= appliedAt, { message: "Deadline cannot be before the applied date", path: ["deadline"] })

export type ApplicationFormValues = z.infer<typeof applicationSchema>
export type ApplicationStatus = (typeof applicationStatuses)[number]
export type ApplicationPlatform = (typeof applicationPlatforms)[number]
