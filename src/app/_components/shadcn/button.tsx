import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/app/_lib/shadcn/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-cm-ring focus-visible:ring-[3px] focus-visible:ring-cm-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-cm-destructive aria-invalid:ring-cm-destructive/20 dark:aria-invalid:ring-cm-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-cm-primary text-cm-primary-foreground hover:bg-cm-primary/90",
        destructive:
          "bg-cm-destructive text-white hover:bg-cm-destructive/90 focus-visible:ring-cm-destructive/20 dark:bg-cm-destructive/60 dark:focus-visible:ring-cm-destructive/40",
        outline:
          "border bg-cm-background shadow-xs hover:bg-cm-accent hover:text-cm-accent-foreground dark:border-cm-input dark:bg-cm-input/30 dark:hover:bg-cm-input/50",
        secondary:
          "bg-cm-secondary text-cm-secondary-foreground hover:bg-cm-secondary/80",
        ghost:
          "hover:bg-cm-accent hover:text-cm-accent-foreground dark:hover:bg-cm-accent/50",
        link: "text-cm-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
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
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
