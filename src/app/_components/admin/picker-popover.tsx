"use client";
import type { ComponentProps } from 'react';
import { Popover } from 'radix-ui';
import { cn } from '@/app/_lib/shadcn/utils';
export function PickerPopoverContent({className,...props}:ComponentProps<typeof Popover.Content>){
 return <Popover.Portal container={typeof document==='undefined'?undefined:document.querySelector<HTMLElement>('.admin-scope')??undefined}>
  <Popover.Content align="start" sideOffset={4} collisionPadding={12} avoidCollisions className={cn('z-[60] max-w-[calc(100vw-24px)] rounded-lg border bg-cm-popover text-cm-popover-foreground shadow-md outline-none',className)} {...props}/>
 </Popover.Portal>;
}
