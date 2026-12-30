'use client';
import {useState,useRef,useContext} from 'react';
import {CalendarHost} from './edit-dialog-content';
import {CalendarIcon} from 'lucide-react';
import {Calendar} from '@/app/_components/shadcn/calendar';
import {Button} from '@/app/_components/shadcn/button';
import {Popover} from '@base-ui/react/popover';

export default function DatePicker({name,initial,required=true}:{name:string;initial?:string|null;required?:boolean}){
 const host=useContext(CalendarHost);
 const container=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false);
 const [value,setValue]=useState(initial||'');
 const selected=value?new Date(value+'T12:00:00'):undefined;
 return <div ref={container}>
  <input type="hidden" name={name} value={value}/>
  <Popover.Root open={open} onOpenChange={setOpen}>
   <Popover.Trigger id={name} render={<Button type="button" variant="outline" size="sm" className="w-full justify-start rounded-lg px-2.5 font-normal aria-expanded:bg-cm-muted"/>}>
    <CalendarIcon data-icon="inline-start"/>{selected?selected.toLocaleDateString('ko-KR',{dateStyle:'long'}):'일자 선택'}
   </Popover.Trigger>
   <Popover.Portal container={host??container}><Popover.Positioner align="start" collisionPadding={10} sideOffset={4} className="z-50"><Popover.Popup className="max-h-[var(--available-height)] overflow-auto rounded-md border bg-cm-background text-cm-foreground shadow-md" aria-label="날짜 선택">
    <Calendar mode="single" selected={selected} defaultMonth={selected} autoFocus
     captionLayout="dropdown" startMonth={new Date(1900,0)} endMonth={new Date(new Date().getFullYear()+20,11)}
     classNames={{dropdowns:'flex gap-1',dropdown_root:'relative text-sm',dropdown:'absolute inset-0 w-full opacity-0 cursor-pointer',caption_label:'inline-flex items-center gap-1 text-sm font-medium'}}
     onSelect={d=>{if(d){setValue([d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'));setOpen(false);}}}/>
    {!required&&<Button type="button" variant="ghost" className="w-full" onClick={()=>{setValue('');setOpen(false)}}>일자 미지정</Button>}
   </Popover.Popup></Popover.Positioner></Popover.Portal>
  </Popover.Root>
 </div>;
}
