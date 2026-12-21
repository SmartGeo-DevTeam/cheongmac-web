"use client"

import * as React from "react"
import { cn } from "@/app/_lib/shadcn/utils"
import { CheckIcon } from "lucide-react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer size-4 shrink-0 rounded-[4px] border border-cm-input shadow-xs transition-shadow outline-none focus-visible:border-cm-ring focus-visible:ring-[3px] focus-visible:ring-cm-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-cm-destructive aria-invalid:ring-cm-destructive/20 data-[state=checked]:border-cm-primary data-[state=checked]:bg-cm-primary data-[state=checked]:text-cm-primary-foreground dark:bg-cm-input/30 dark:aria-invalid:ring-cm-destructive/40 dark:data-[state=checked]:bg-cm-primary",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
