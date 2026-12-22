"use client";
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Label } from '@/app/_components/shadcn/label';
import ColorPicker from '@/app/_components/admin/color-picker';
import DateRangePicker from '@/app/_components/admin/date-range-picker';
import type { HomePopup } from '@/app/_types/admin/home-popup';
const parse=(s:string|null|undefined)=>s?new Date(s+'T00:00:00'):undefined;
const date=(d:Date|undefined)=>d?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';
export default function PopupFields({row,field}:{row:HomePopup|null;field:"range"|"color"}){
 const [color,setColor]=useState(row?.background_color??'#000000');
 const [range,setRange]=useState<DateRange|undefined>(row?.starts_on?{from:parse(row.starts_on),to:parse(row.ends_on)}:undefined);
 return field === "color" ? <div className="grid gap-1"><Label htmlFor="popup-color">배경색 (HEX)</Label><ColorPicker id="popup-color" color={color} onChange={setColor}/><input type="hidden" name="background_color" value={color}/></div> : <div className="grid gap-1"><Label htmlFor="popup-range">노출 기간</Label><DateRangePicker id="popup-range" value={range} onChange={setRange}/><input type="hidden" name="starts_on" value={date(range?.from)}/><input type="hidden" name="ends_on" value={date(range?.to)}/></div>;
}
