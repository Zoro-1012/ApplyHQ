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

export const applicationVolume = [18, 24, 20, 29, 35, 32, 42, 49, 44, 56, 63, 72]

export const platformDistribution = [
  { name: "LinkedIn", value: 38, color: "bg-blue-500" },
  { name: "Company sites", value: 29, color: "bg-violet-500" },
  { name: "Referrals", value: 21, color: "bg-emerald-500" },
  { name: "Other", value: 12, color: "bg-amber-400" },
]

export const upcomingDeadlines = [
  { company: "Linear", title: "Complete take-home assignment", date: "Today", time: "6:00 PM", accent: "bg-violet-500", logo: "◒" },
  { company: "Vercel", title: "Frontend system design interview", date: "Tomorrow", time: "10:30 AM", accent: "bg-zinc-900", logo: "▲" },
  { company: "Figma", title: "Send follow-up note", date: "Jul 21", time: "9:00 AM", accent: "bg-rose-500", logo: "F" },
]

export const interviewTimeline = [
  { company: "Vercel", title: "Frontend system design", date: "Tomorrow", time: "10:30 AM", type: "Interview", color: "bg-violet-500" },
  { company: "Linear", title: "Technical assessment review", date: "Jul 20", time: "2:00 PM", type: "Review", color: "bg-blue-500" },
  { company: "Figma", title: "Recruiter screen", date: "Jul 23", time: "11:00 AM", type: "Interview", color: "bg-rose-500" },
]

export const activityFeed = [
  { title: "Interview scheduled", detail: "Vercel · Frontend system design", time: "32 min ago", icon: "calendar", tone: "bg-violet-100 text-violet-600" },
  { title: "Application moved to OA", detail: "Linear · Product Engineer", time: "2 hours ago", icon: "spark", tone: "bg-amber-100 text-amber-600" },
  { title: "Application submitted", detail: "Notion · Software Engineer", time: "Yesterday", icon: "send", tone: "bg-blue-100 text-blue-600" },
] as const
