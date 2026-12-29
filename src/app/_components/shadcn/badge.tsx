import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/app/_lib/shadcn/utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-cm-ring focus-visible:ring-[3px] focus-visible:ring-cm-ring/50 aria-invalid:border-cm-destructive aria-invalid:ring-cm-destructive/20 dark:aria-invalid:ring-cm-destructive/40 [&>svg]:pointer-events-none has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:size-3!",
  {
    variants: {
      variant: {
        orange: "bg-[#ffedd5] text-[#9a3412]",
        amber: "bg-[#fef3c7] text-[#92400e]",
        lime: "bg-[#ecfccb] text-[#3f6212]",
        teal: "bg-[#ccfbf1] text-[#115e59]",
        indigo: "bg-[#e0e7ff] text-[#3730a3]",
        pink: "bg-[#fce7f3] text-[#9d174d]",
        blue: "bg-[#dbeafe] text-[#1e40af]",
        green: "bg-[#dcfce7] text-[#166534]",
        sky: "bg-[#e0f2fe] text-[#075985]",
        purple: "bg-[#f3e8ff] text-[#6b21a8]",
        red: "bg-[#fee2e2] text-[#991b1b]",
        gray: "bg-[#f3f4f6] text-[#374151]",
        default: "bg-cm-primary text-cm-primary-foreground [a&]:hover:bg-cm-primary/90",
        secondary:
          "bg-cm-secondary text-cm-secondary-foreground [a&]:hover:bg-cm-secondary/90",
        destructive:
          "bg-cm-destructive/10 text-cm-destructive focus-visible:ring-cm-destructive/20 dark:bg-cm-destructive/20 dark:focus-visible:ring-cm-destructive/40 [a&]:hover:bg-cm-destructive/20",
        outline:
          "border-cm-border text-cm-foreground [a&]:hover:bg-cm-accent [a&]:hover:text-cm-accent-foreground",
        ghost: "[a&]:hover:bg-cm-accent [a&]:hover:text-cm-accent-foreground",
        link: "text-cm-primary underline-offset-4 [a&]:hover:underline",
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
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
