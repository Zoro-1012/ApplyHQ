import { Badge } from "@client/components/ui/badge"
import type { ApplicationStatus } from "@shared/application-schema"
import { STATUS_PULSES, statusBadgeStyle } from "@shared/status-styles"
import { cn } from "@shared/utils"

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-7 rounded-full border px-3 text-xs font-medium transition-colors duration-200",
        statusBadgeStyle(status)
      )}
    >
      <span className="relative flex size-1.5 shrink-0">
        {STATUS_PULSES[status as ApplicationStatus] && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-50" />
        )}
        <span className="relative inline-flex size-1.5 rounded-full bg-current opacity-90" />
      </span>
      {status}
    </Badge>
  )
}
