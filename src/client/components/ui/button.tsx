import { isValidElement } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@shared/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#471eff]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090f] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "gradient-primary text-white hover:scale-[1.02] hover:glow-purple-sm",
        outline:
          "border-white/[0.08] bg-white/[0.03] text-white backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06]",
        secondary:
          "bg-[#0f1020] text-[#9fa5b5] hover:bg-[#161830] hover:text-white",
        ghost:
          "text-[#9fa5b5] hover:bg-white/[0.06] hover:text-white",
        destructive:
          "bg-[#ff5a6a]/10 text-[#ff5a6a] hover:bg-[#ff5a6a]/20",
        link: "text-[#c50eff] underline-offset-4 hover:underline",
        glass:
          "border-white/[0.08] bg-[#121426]/80 text-white backdrop-blur-xl hover:border-white/[0.14] hover:bg-[#161830]/90",
      },
      size: {
        default: "h-11 gap-2 px-5",
        xs: "h-8 gap-1 px-3 text-xs",
        sm: "h-9 gap-1.5 px-4 text-[0.8125rem]",
        lg: "h-12 gap-2 px-6 text-base",
        icon: "size-11",
        "icon-xs": "size-8",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  render,
  nativeButton,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  // Base UI warns when a button renders as something other than <button> while
  // still claiming native button semantics, which broke every `render={<Link/>}`
  // call site. Detect the rendered element instead of making each caller
  // remember to pass nativeButton={false}.
  const rendersNativeButton =
    render === undefined || (isValidElement(render) && render.type === "button")

  return (
    <ButtonPrimitive
      data-slot="button"
      render={render}
      nativeButton={nativeButton ?? rendersNativeButton}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
