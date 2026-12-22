"use client";
import type { ComponentProps } from 'react';
import { Popover as Primitive } from 'radix-ui';
import { cn } from '@/app/_lib/shadcn/utils';
export const Popover=Primitive.Root;
export const PopoverTrigger=Primitive.Trigger;
export function PopoverContent({className,align='start',sideOffset=4,...props}:ComponentProps<typeof Primitive.Content>){
 return <Primitive.Portal container={typeof document==='undefined'?undefined:document.querySelector<HTMLElement>('.admin-scope')??undefined}><Primitive.Content data-slot="popover-content" align={align} sideOffset={sideOffset} collisionPadding={12} className={cn('z-[60] max-w-[calc(100vw-24px)] rounded-lg border bg-cm-popover text-cm-popover-foreground shadow-md outline-none',className)} {...props}/></Primitive.Portal>;
}
