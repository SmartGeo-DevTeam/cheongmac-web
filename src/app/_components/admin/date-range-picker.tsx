"use client";
import { useEffect,useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { Calendar } from '@/app/_components/shadcn/calendar';
import { Popover, PopoverTrigger, PopoverContent } from '@/app/_components/shadcn/popover';
import { Button } from '@/app/_components/shadcn/button';
const format=(d:Date)=>new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',year:'numeric'}).format(d);
export default function DateRangePicker({id,value,onChange,placeholder="상시 노출",clearLabel="상시 노출",allowPast=false}:{id:string;value:DateRange|undefined;onChange:(value:DateRange|undefined)=>void;placeholder?:string;clearLabel?:string;allowPast?:boolean}){
 const [months,setMonths]=useState(1);
 const [open,setOpen]=useState(false);
 const [draft,setDraft]=useState<DateRange|undefined>(value);
 const [anchor,setAnchor]=useState<Date|undefined>();
 const todayKey=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const [year,month,date]=todayKey.split('-').map(Number);
 const tomorrow=new Date(year,month-1,date+1);
 function selectDay(day:Date){if(!anchor){setAnchor(day);setDraft({from:day,to:undefined});return;} const next={from:day<anchor?day:anchor,to:day<anchor?anchor:day};onChange(next);setDraft(next);setAnchor(undefined);setOpen(false);}

 useEffect(()=>{const mq=window.matchMedia('(min-width: 640px)');const update=()=>setMonths(mq.matches?2:1);update();mq.addEventListener('change',update);return()=>mq.removeEventListener('change',update);},[]);
 return <Popover open={open} onOpenChange={v=>{setOpen(v);setAnchor(undefined);setDraft(value);}}><PopoverTrigger asChild><Button id={id} type="button" variant="outline" size="sm" className="w-full justify-start rounded-lg px-2.5 font-normal aria-expanded:bg-cm-muted"><CalendarIcon data-icon="inline-start"/>{value?.from?`${format(value.from)}${value.to?' - '+format(value.to):''}`:placeholder}</Button></PopoverTrigger><PopoverContent className="w-auto max-h-[var(--radix-popover-content-available-height)] overflow-auto p-0"><Calendar mode="range" disabled={allowPast?undefined:{before:tomorrow}} defaultMonth={value?.from} selected={draft} onSelect={()=>{}} onDayClick={(day,modifiers)=>{if(!modifiers.disabled)selectDay(day);}} numberOfMonths={months}/><div className="border-t p-2"><Button type="button" variant="ghost" size="sm" className="w-full" onClick={()=>{onChange(undefined);setDraft(undefined);setAnchor(undefined);setOpen(false);}}>{clearLabel}</Button></div></PopoverContent></Popover>;
}
