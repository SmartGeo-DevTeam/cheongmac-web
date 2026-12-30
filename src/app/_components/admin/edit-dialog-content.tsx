'use client';
import {createContext,useRef,type RefObject} from 'react';
export const CalendarHost=createContext<RefObject<HTMLDivElement|null>|null>(null);
import type { ComponentProps } from 'react';
import { DialogContent } from '@/app/_components/shadcn/dialog';
import { cn } from '@/app/_lib/shadcn/utils';
export default function AdminEditDialogContent({className,calendar,children,...props}: ComponentProps<typeof DialogContent>&{calendar?:boolean}) {
 const host=useRef<HTMLDivElement>(null);
 if(calendar)return <DialogContent {...props} className={cn('block overflow-visible p-0',className)}>
  <div ref={host} className="relative z-50"/>
  <CalendarHost.Provider value={host}><div className="grid max-h-[90dvh] gap-9 overflow-y-auto p-6">{children}</div></CalendarHost.Provider>
 </DialogContent>;
 return <DialogContent {...props} children={children} className={cn('max-h-[90vh] overflow-y-auto gap-9',className)}/>;
}
