import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@shared/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-all [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "gradient-primary text-white",
        secondary: "border-white/[0.08] bg-white/[0.06] text-[#9fa5b5]",
        destructive: "bg-[#ff5a6a]/10 text-[#ff5a6a]",
        outline: "border-white/[0.08] text-[#9fa5b5]",
        ghost: "text-[#9fa5b5] hover:bg-white/[0.06]",
        link: "text-[#c50eff] underline-offset-4 hover:underline",
        success: "bg-[#00d084]/10 text-[#00d084]",
        warning: "bg-[#ffb547]/10 text-[#ffb547]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
