import { z } from "zod"

const optionalText = z.string().trim().max(2_000).optional().or(z.literal(""))

export const applicationSchema = z.object({
  company: z.string().trim().min(1, "Company is required").max(120),
  role: z.string().trim().min(1, "Role is required").max(160),
  platform: z.string().trim().min(1, "Platform is required").max(80),
  status: z.enum(["Applied", "OA", "Interview", "Offer", "Rejected", "Ghosted"]),
  appliedAt: z.string().min(1, "Applied date is required"),
  deadline: z.string().optional().or(z.literal("")),
  location: optionalText,
  salary: optionalText,
  jobUrl: z.union([z.literal(""), z.string().trim().url("Enter a valid URL")]),
  resumeVersion: optionalText,
  notes: optionalText,
})

export type ApplicationFormValues = z.infer<typeof applicationSchema>
