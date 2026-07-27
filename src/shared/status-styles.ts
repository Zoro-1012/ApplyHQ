/**
 * One badge palette for every status, shared by the dashboard and the
 * applications table. Previously each maintained its own map and they had
 * drifted apart — one used the premium dark tokens, the other light-mode
 * zinc/sky classes that were invisible against the dark shell.
 */

import type { ApplicationStatus } from "@shared/application-schema"

export const STATUS_BADGE_STYLES: Record<ApplicationStatus, string> = {
  "Recruiter Outreach": "bg-[#00b8d9]/10 text-[#4fd8ef] border-[#00b8d9]/20",
  Applied: "bg-[#471eff]/10 text-[#9fa5ff] border-[#471eff]/20",
  "Resume Viewed": "bg-[#2f80ed]/10 text-[#7fb0f5] border-[#2f80ed]/20",
  OA: "bg-[#ffb547]/10 text-[#ffb547] border-[#ffb547]/20",
  Interview: "bg-[#c50eff]/10 text-[#e099ff] border-[#c50eff]/20",
  "HR Round": "bg-[#e879f9]/10 text-[#f0abfc] border-[#e879f9]/20",
  "Manager Round": "bg-[#818cf8]/10 text-[#a5b4fc] border-[#818cf8]/20",
  Offer: "bg-[#00d084]/10 text-[#00d084] border-[#00d084]/20",
  Rejected: "bg-[#ff5a6a]/10 text-[#ff5a6a] border-[#ff5a6a]/20",
  Ghosted: "bg-white/[0.06] text-[#9fa5b5] border-white/[0.08]",
  Withdrawn: "bg-[#f59e0b]/10 text-[#fbbf24] border-[#f59e0b]/20",
}

/** Stages worth drawing attention to with a pulsing dot. */
export const STATUS_PULSES: Partial<Record<ApplicationStatus, boolean>> = {
  OA: true,
  Interview: true,
  "HR Round": true,
  "Manager Round": true,
}

/** Solid accent colours, used for timeline dots and avatars. */
export const STATUS_ACCENTS: Record<ApplicationStatus, string> = {
  "Recruiter Outreach": "bg-[#00b8d9]",
  Applied: "bg-[#471eff]",
  "Resume Viewed": "bg-[#2f80ed]",
  OA: "bg-[#ffb547]",
  Interview: "bg-[#c50eff]",
  "HR Round": "bg-[#e879f9]",
  "Manager Round": "bg-[#818cf8]",
  Offer: "bg-[#00d084]",
  Rejected: "bg-[#ff5a6a]",
  Ghosted: "bg-[#6e7386]",
  Withdrawn: "bg-[#f59e0b]",
}

export function statusBadgeStyle(status: string): string {
  return STATUS_BADGE_STYLES[status as ApplicationStatus] ?? STATUS_BADGE_STYLES.Applied
}

export function statusAccent(status: string): string {
  return STATUS_ACCENTS[status as ApplicationStatus] ?? STATUS_ACCENTS.Applied
}
