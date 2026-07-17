export const applicationStatuses = ["Applied", "OA", "Interview", "Offer", "Rejected", "Ghosted"] as const
export type ApplicationStatus = (typeof applicationStatuses)[number]
export type Application = { id: string; company: string; role: string; platform: string; status: ApplicationStatus; appliedDate: string; logo: string; logoClassName: string }
export const applications: Application[] = [
  { id: "1", company: "Vercel", role: "Software Engineer, Frontend", platform: "Company site", status: "Interview", appliedDate: "Jul 16, 2026", logo: "▲", logoClassName: "bg-black text-white" },
  { id: "2", company: "Linear", role: "Product Engineer", platform: "LinkedIn", status: "OA", appliedDate: "Jul 15, 2026", logo: "◒", logoClassName: "bg-violet-600 text-white" },
  { id: "3", company: "Notion", role: "Software Engineer", platform: "Referral", status: "Applied", appliedDate: "Jul 14, 2026", logo: "N", logoClassName: "bg-stone-800 text-white" },
  { id: "4", company: "Figma", role: "Frontend Engineer", platform: "Company site", status: "Interview", appliedDate: "Jul 12, 2026", logo: "F", logoClassName: "bg-gradient-to-br from-rose-500 via-violet-500 to-sky-400 text-white" },
  { id: "5", company: "Ramp", role: "Software Engineer", platform: "Wellfound", status: "Rejected", appliedDate: "Jul 10, 2026", logo: "R", logoClassName: "bg-zinc-900 text-white" },
  { id: "6", company: "PostHog", role: "Full Stack Engineer", platform: "LinkedIn", status: "Ghosted", appliedDate: "Jul 08, 2026", logo: "P", logoClassName: "bg-orange-500 text-white" },
  { id: "7", company: "Raycast", role: "Software Engineer", platform: "Company site", status: "Offer", appliedDate: "Jul 04, 2026", logo: "✦", logoClassName: "bg-blue-600 text-white" },
]
export const dashboardStats = [
  { label: "Total applications", value: "24", change: "+12.5%", description: "vs. last month", tone: "blue" },
  { label: "Interviews", value: "6", change: "+20.0%", description: "vs. last month", tone: "violet" },
  { label: "Offers", value: "2", change: "+100%", description: "vs. last month", tone: "emerald" },
  { label: "Rejections", value: "8", change: "-11.1%", description: "vs. last month", tone: "rose" },
] as const
