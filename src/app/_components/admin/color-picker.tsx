"use client";
import { HexColorPicker, HexColorInput } from 'react-colorful';
import { Popover } from 'radix-ui';
import { Button } from '@/app/_components/shadcn/button';
import { PickerPopoverContent } from './picker-popover';
export default function ColorPicker({id,color,onChange}:{id:string;color:string;onChange:(value:string)=>void}){
 return <div className="flex gap-2"><Popover.Root><Popover.Trigger asChild><Button type="button" variant="outline" aria-label="색상 선택"><span className="size-5 rounded border" style={{backgroundColor:color}}/></Button></Popover.Trigger><PickerPopoverContent className="p-3"><HexColorPicker color={color} onChange={onChange}/></PickerPopoverContent></Popover.Root><HexColorInput id={id} prefixed color={color} onChange={onChange} className="h-9 min-w-0 flex-1 rounded-md border border-cm-input bg-transparent px-3 text-cm-foreground"/></div>;
}
