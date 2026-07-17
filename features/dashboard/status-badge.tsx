import { Badge } from "@/components/ui/badge"
import type { ApplicationStatus } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
const styles: Record<ApplicationStatus, string> = { Applied: "bg-sky-50 text-sky-700 ring-sky-600/15", OA: "bg-amber-50 text-amber-700 ring-amber-600/15", Interview: "bg-violet-50 text-violet-700 ring-violet-600/15", Offer: "bg-emerald-50 text-emerald-700 ring-emerald-600/15", Rejected: "bg-rose-50 text-rose-700 ring-rose-600/15", Ghosted: "bg-zinc-100 text-zinc-600 ring-zinc-500/15" }
export function StatusBadge({ status }: { status: ApplicationStatus }) { return <Badge variant="outline" className={cn("border-0 px-2 py-0.5 font-medium ring-1", styles[status])}><span className="size-1.5 rounded-full bg-current opacity-70" />{status}</Badge> }
