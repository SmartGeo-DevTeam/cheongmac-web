"use client"

import * as React from "react"
import { cn } from "@/app/_lib/shadcn/utils"
import { Switch as SwitchPrimitive } from "radix-ui"

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-all outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-cm-ring focus-visible:ring-[3px] focus-visible:ring-cm-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-cm-destructive aria-invalid:ring-[3px] aria-invalid:ring-cm-destructive/20 dark:aria-invalid:border-cm-destructive/50 dark:aria-invalid:ring-cm-destructive/40 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] data-[state=checked]:bg-cm-primary data-[state=unchecked]:bg-cm-input dark:data-[state=unchecked]:bg-cm-input/80",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-full bg-cm-background ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0 dark:data-[state=checked]:bg-cm-primary-foreground dark:data-[state=unchecked]:bg-cm-foreground"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
