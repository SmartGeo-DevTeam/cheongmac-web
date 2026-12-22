"use client";

import type { CSSProperties } from "react";
import { CircleCheck, Info, TriangleAlert, OctagonX, LoaderCircle } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/** shadcn Sonner adapter for the existing cm-scoped admin theme. */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      className="toaster group"
      icons={{ success: <CircleCheck className="size-4" />, info: <Info className="size-4" />, warning: <TriangleAlert className="size-4" />, error: <OctagonX className="size-4" />, loading: <LoaderCircle className="size-4 animate-spin" /> }}
      style={{ "--normal-bg": "var(--cm-popover)", "--normal-text": "var(--cm-popover-foreground)", "--normal-border": "var(--cm-border)", "--border-radius": "var(--radius)" } as CSSProperties}
      {...props}
    />
  );
}
