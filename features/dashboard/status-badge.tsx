import { Badge } from "@/components/ui/badge"
import type { ApplicationStatus } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

const styles: Record<ApplicationStatus, string> = {
  Applied: "bg-[#471eff]/10 text-[#9fa5ff] border-[#471eff]/20",
  OA: "bg-[#ffb547]/10 text-[#ffb547] border-[#ffb547]/20",
  Interview: "bg-[#c50eff]/10 text-[#e099ff] border-[#c50eff]/20",
  Offer: "bg-[#00d084]/10 text-[#00d084] border-[#00d084]/20",
  Rejected: "bg-[#ff5a6a]/10 text-[#ff5a6a] border-[#ff5a6a]/20",
  Ghosted: "bg-white/[0.06] text-[#9fa5b5] border-white/[0.08]",
}

const pulse: Partial<Record<ApplicationStatus, boolean>> = {
  Interview: true,
  OA: true,
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-7 rounded-full border px-3 text-xs font-medium transition-colors duration-200",
        styles[status]
      )}
    >
      <span className="relative flex size-1.5 shrink-0">
        {pulse[status] && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-50" />
        )}
        <span className="relative inline-flex size-1.5 rounded-full bg-current opacity-90" />
      </span>
      {status}
    </Badge>
  )
}