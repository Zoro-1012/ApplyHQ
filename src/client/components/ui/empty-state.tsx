import type { LucideIcon } from "lucide-react"

import { cn } from "@shared/utils"

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center",
        className
      )}
    >
      <span className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-[#9fa5b5]">
        <Icon className="size-6" />
      </span>
      <p className="text-base font-medium text-white">{title}</p>
      <p className="mt-2 max-w-sm text-sm text-secondary">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
