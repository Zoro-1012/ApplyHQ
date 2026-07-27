import * as React from "react"

import { cn } from "@shared/utils"

function PremiumCard({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="premium-card"
      className={cn(
        "glass-panel glass-panel-hover card-lift overflow-hidden rounded-[1.375rem]",
        className
      )}
      {...props}
    />
  )
}

function PremiumCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="premium-card-header"
      className={cn("flex flex-col gap-1 p-6 pb-0", className)}
      {...props}
    />
  )
}

function PremiumCardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="premium-card-title"
      className={cn("text-lg font-medium tracking-tight text-white", className)}
      {...props}
    />
  )
}

function PremiumCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="premium-card-description"
      className={cn("text-sm text-secondary", className)}
      {...props}
    />
  )
}

function PremiumCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="premium-card-content"
      className={cn("p-6", className)}
      {...props}
    />
  )
}

export {
  PremiumCard,
  PremiumCardContent,
  PremiumCardDescription,
  PremiumCardHeader,
  PremiumCardTitle,
}
