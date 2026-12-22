"use client";
import { createContext, useContext, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { Button } from '@/app/_components/shadcn/button';

const Ready = createContext(false);
const text = (data: FormData, key: string) => String(data.get(key) ?? '').trim();
const linesValid = (value: string) => { const lines=value.split(/\r?\n/).map(x=>x.trim()); return lines.length<=8 && lines.every(x=>x.length>0&&x.length<=300); };
const linkValid = (value: string) => /^\/(?!\/)[^\\\s%]*$/.test(value)&&value.length<=500;
function snapshot(form: HTMLFormElement) {
 return JSON.stringify(Array.from(new FormData(form).entries()).map(([key,value])=>[key,typeof value==='string'?(key==='background_color'?value.trim().toLowerCase():value.trim()):value.size?[value.name,value.size,value.type,value.lastModified]:null]));
}
function valid(form: HTMLFormElement) {
 if(Array.from(form.elements).some(el=>(el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement||el instanceof HTMLSelectElement)&&el.willValidate&&(!el.validity.valid||(el.required&&el.type!=='file'&&!el.value.trim())))) return false;
 const data=new FormData(form), get=(key:string)=>text(data,key);
 if(data.has('background_color')) {
  const from=get('starts_on'),to=get('ends_on');
  const colorInput=form.querySelector<HTMLInputElement>('#popup-color');
  if(!/^#[0-9a-f]{6}$/i.test(get('background_color'))||(colorInput&&!/^#[0-9a-f]{6}$/i.test(colorInput.value))||!linesValid(get('lines'))||!linkValid(get('link_url'))||!get('icon')||!!from!==!!to||(from&&(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)))return false;
 }
 if(data.has('action_type')&&(!linesValid(get('description_lines'))||(get('action_type')==='link'&&!linkValid(get('link_url')))))return false;
 return true;
}
export function AdminSaveButton({disabled,...props}:ComponentProps<typeof Button>) {
 const ready=useContext(Ready);
 return <Button {...props} type="submit" disabled={disabled||!ready}/>;
}
/** Compare submitted values, including controlled hidden inputs and selected files. */
export default function AdminEditForm({onSubmit,requireChange=true,...props}:Omit<ComponentProps<'form'>,'className'>&{requireChange?:boolean}) {
 const ref=useRef<HTMLFormElement>(null);
 const initial=useRef<string|null>(null);
 const [ready,setReady]=useState(false);
 const evaluate=()=>{const form=ref.current;return !!form&&(!requireChange||snapshot(form)!==initial.current)&&valid(form);};
 useLayoutEffect(()=>{
  const form=ref.current;if(!form)return;
  initial.current=snapshot(form);
  const update=()=>setReady(evaluate());
  const observer=new MutationObserver(update);
  observer.observe(form,{subtree:true,childList:true,attributes:true,attributeFilter:['value','checked','disabled','required']});
  form.addEventListener('input',update);form.addEventListener('change',update);
  update();
  return()=>{observer.disconnect();form.removeEventListener('input',update);form.removeEventListener('change',update);};
 },[requireChange]);
 return <Ready.Provider value={ready}><form {...props} ref={ref} className="grid gap-6" onSubmit={event=>{if(!evaluate()){event.preventDefault();return;}onSubmit?.(event);}}/></Ready.Provider>;
}
