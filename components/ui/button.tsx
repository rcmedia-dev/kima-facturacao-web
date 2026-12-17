import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg font-semibold text-[13px] whitespace-nowrap transition-colors duration-150 outline-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary hover:bg-primary/90 text-primary-foreground shadow-none",
        outline:
          "border border-border bg-transparent text-foreground hover:border-primary/50 hover:text-primary hover:bg-accent",
        secondary:
          "bg-muted text-foreground border border-border hover:bg-muted/70",
        ghost:
          "text-muted-foreground hover:bg-muted hover:text-foreground",
        destructive:
          "bg-red-600 hover:bg-red-700 text-white shadow-none",
        success:
          "bg-emerald-600 hover:bg-emerald-700 text-white shadow-none",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-3.5 py-2 gap-1.5",
        xs: "h-7 px-2 text-[11.5px] rounded-md gap-1",
        sm: "h-8 px-2.5 text-xs rounded-lg gap-1.5",
        lg: "h-11 px-5 py-2.5 text-sm rounded-lg gap-2",
        icon: "size-9 rounded-lg",
        "icon-xs": "size-7 rounded-lg",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-11 rounded-xl",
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
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
