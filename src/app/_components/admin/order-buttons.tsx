"use client";
import { ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/app/_components/shadcn/button';
export default function OrderButtons({label,upDisabled,downDisabled,onUp,onDown}:{label?:string;upDisabled:boolean;downDisabled:boolean;onUp:()=>void;onDown:()=>void}) {
 const prefix=label?`${label} `:'';
 return <div className="inline-flex shrink-0 items-center gap-1"><Button type="button" variant="outline" size="icon" aria-label={`${prefix}이전 순서`} disabled={upDisabled} onClick={onUp}><ArrowUp className="size-4"/></Button><Button type="button" variant="outline" size="icon" aria-label={`${prefix}다음 순서`} disabled={downDisabled} onClick={onDown}><ArrowDown className="size-4"/></Button></div>;
}

/** The same compact order cell used by the home slide list. */
export function OrderCell({index,count,disabled=false,label,onMove}:{index:number;count:number;disabled?:boolean;label?:string;onMove:(direction:-1|1)=>void}){
 if(index<0)return <span>-</span>;
 return <div className="inline-flex items-center gap-2 whitespace-nowrap">
  <span className="mr-1 min-w-4 text-center tabular-nums">{index+1}</span>
  <OrderButtons label={label} upDisabled={disabled||index===0} downDisabled={disabled||index===count-1} onUp={()=>onMove(-1)} onDown={()=>onMove(1)}/>
 </div>;
}
