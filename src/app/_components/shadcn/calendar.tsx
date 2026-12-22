"use client";
import * as React from 'react';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { DayPicker, type DayButton } from 'react-day-picker';
import { ko } from 'react-day-picker/locale';
import { Button, buttonVariants } from './button';
import { cn } from '@/app/_lib/shadcn/utils';

// Radix-project adaptation of the shadcn Calendar layout; no DayPicker CSS import.
export function Calendar({className,classNames,showOutsideDays=true,components,locale=ko,...props}:React.ComponentProps<typeof DayPicker>){
 return <DayPicker locale={locale} labels={{labelPrevious:()=>'이전 달',labelNext:()=>'다음 달',labelNav:()=>'달력 탐색',labelDayButton:(date,modifiers)=>`${new Intl.DateTimeFormat('ko-KR',{dateStyle:'full'}).format(date)}${modifiers.today?', 오늘':''}${modifiers.selected?', 선택됨':''}`}} showOutsideDays={showOutsideDays} className={cn('bg-cm-background p-3 [--cell-size:--spacing(7)] [--cell-radius:var(--radius-md)]',className)} classNames={{
 root:'w-fit', months:'relative flex flex-col gap-4 sm:flex-row', month:'flex w-full flex-col gap-3',
 nav:'absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1',
 button_previous:cn(buttonVariants({variant:'ghost'}),'size-(--cell-size) p-0 select-none aria-disabled:opacity-50'),
 button_next:cn(buttonVariants({variant:'ghost'}),'size-(--cell-size) p-0 select-none aria-disabled:opacity-50'),
 month_caption:'flex h-(--cell-size) items-center justify-center px-(--cell-size)', caption_label:'text-sm font-medium select-none',
 month_grid:'w-full border-collapse', weekdays:'flex', weekday:'w-(--cell-size) text-center text-xs font-normal text-cm-muted-foreground',
 week:'mt-1 flex w-full', day:'relative size-(--cell-size) p-0 text-center select-none',
 range_start:'rounded-l-md bg-cm-muted', range_middle:'rounded-none bg-cm-muted', range_end:'rounded-r-md bg-cm-muted',
 today:'rounded-md bg-cm-accent text-cm-accent-foreground', outside:'text-cm-muted-foreground', disabled:'opacity-50', hidden:'invisible', ...classNames
 }} components={{Chevron:({className,orientation,...rest})=>{const Icon=orientation==='left'?ChevronLeft:orientation==='right'?ChevronRight:ChevronDown;return <Icon className={cn('size-4',className)} {...rest}/>;},DayButton:CalendarDayButton,...components}} {...props}/>;
}
function CalendarDayButton({className,day,modifiers,...props}:React.ComponentProps<typeof DayButton>){
 const ref=React.useRef<HTMLButtonElement>(null);
 React.useEffect(()=>{if(modifiers.focused)ref.current?.focus();},[modifiers.focused]);
 return <Button ref={ref} variant="ghost" size="icon" data-day={day.date.toLocaleDateString()} data-selected-single={modifiers.selected&&!modifiers.range_start&&!modifiers.range_end&&!modifiers.range_middle} data-range-start={modifiers.range_start} data-range-end={modifiers.range_end} data-range-middle={modifiers.range_middle} className={cn('relative isolate z-10 size-(--cell-size) rounded-(--cell-radius) p-0 font-normal transition-none hover:bg-cm-muted hover:text-cm-foreground data-[selected-single=true]:bg-cm-primary data-[selected-single=true]:text-cm-primary-foreground data-[selected-single=true]:hover:bg-cm-primary data-[selected-single=true]:hover:text-cm-primary-foreground data-[range-start=true]:bg-cm-primary data-[range-start=true]:text-cm-primary-foreground data-[range-start=true]:hover:bg-cm-primary data-[range-start=true]:hover:text-cm-primary-foreground data-[range-end=true]:bg-cm-primary data-[range-end=true]:text-cm-primary-foreground data-[range-end=true]:hover:bg-cm-primary data-[range-end=true]:hover:text-cm-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-cm-muted data-[range-middle=true]:text-cm-foreground data-[range-middle=true]:hover:bg-cm-muted data-[range-middle=true]:hover:text-cm-foreground',className)} {...props}/>;
}
