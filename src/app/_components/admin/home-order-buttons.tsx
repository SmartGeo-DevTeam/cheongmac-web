"use client";
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import OrderButtons from '@/app/_components/admin/order-buttons';
import { moveHomeOrder } from '@/app/_lib/admin/home/order-actions';
type Row = { id:string; version:string; order:number };
export default function HomeOrderButtons({kind,rows,id}:{kind:'popups'|'slides'|'specialties';rows:Row[];id:string}) {
 const router=useRouter(); const [busy,setBusy]=useState(false); const [pending,startTransition]=useTransition();
 const ordered=[...rows].sort((a,b)=>a.order-b.order); const index=ordered.findIndex(r=>r.id===id);
 if(index<0)return <span>-</span>;
 async function move(direction:-1|1){const a=ordered[index],b=ordered[index+direction];if(!b||busy||pending)return;setBusy(true);try{const result=await moveHomeOrder(kind,a.id,a.version,b.id,b.version,direction);if(!result.ok)toast.error('순서를 변경하지 못했습니다. 새로고침 후 다시 시도해 주세요.');startTransition(()=>router.refresh());}catch{toast.error('요청에 실패했습니다.');}finally{setBusy(false);}}
 return <div className="inline-flex items-center gap-2 whitespace-nowrap"><span className="mr-1 min-w-4 text-center tabular-nums">{ordered[index].order}</span><OrderButtons upDisabled={busy||pending||index===0} downDisabled={busy||pending||index===ordered.length-1} onUp={()=>void move(-1)} onDown={()=>void move(1)}/></div>;
}
