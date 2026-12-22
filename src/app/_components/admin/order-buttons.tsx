"use client";
import { ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/app/_components/shadcn/button';
export default function OrderButtons({label,upDisabled,downDisabled,onUp,onDown}:{label?:string;upDisabled:boolean;downDisabled:boolean;onUp:()=>void;onDown:()=>void}) {
 const prefix=label?`${label} `:'';
 return <div className="inline-flex shrink-0 items-center gap-1"><Button type="button" variant="outline" size="icon" aria-label={`${prefix}이전 순서`} disabled={upDisabled} onClick={onUp}><ArrowUp className="size-4"/></Button><Button type="button" variant="outline" size="icon" aria-label={`${prefix}다음 순서`} disabled={downDisabled} onClick={onDown}><ArrowDown className="size-4"/></Button></div>;
}
