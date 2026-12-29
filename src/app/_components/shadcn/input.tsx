import * as React from "react"
import { cn } from "@/app/_lib/shadcn/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-cm-input bg-transparent px-3 py-1 text-base text-cm-foreground shadow-xs transition-[color,box-shadow] outline-none selection:bg-cm-primary selection:text-cm-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-cm-foreground placeholder:text-cm-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-cm-input/30",
        "focus-visible:border-cm-ring focus-visible:ring-[3px] focus-visible:ring-cm-ring/50",
        "aria-invalid:border-cm-destructive aria-invalid:ring-cm-destructive/20 dark:aria-invalid:ring-cm-destructive/40",
        type === "file" && "cursor-pointer file:cursor-pointer",
        className
      )}
      {...props}
    />
  )
}

export { Input }
