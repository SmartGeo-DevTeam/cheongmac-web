'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/app/_components/shadcn/button';
import {Dialog,DialogTitle,DialogContent,DialogTrigger,DialogDescription} from '@/app/_components/shadcn/dialog';
import {linkDoctor} from '@/app/_lib/admin/common/consultation/actions';
import type {DoctorChoice} from '@/app/_lib/admin/common/consultation/queries.server';
import type {Member} from '@/app/_types/admin/member';
export default function DoctorLink({member,choices}:{member:Pick<Member,'email'|'id'>;choices:DoctorChoice[]}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');
 const current=choices.find(d=>d.user_id===member.id);
 const router=useRouter();
 return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm" variant="outline">{current?'의료진 · '+current.name:'의료진 연결'}</Button></DialogTrigger>
 <DialogContent><DialogTitle>의료진 권한 설정</DialogTitle><DialogDescription>{member.email??member.id} 계정에 배정된 상담의 열람·답변 권한을 부여합니다. 본인 확인 후 연결하세요. 연결을 해제해도 기존 상담은 의료진 기록에 남습니다.</DialogDescription>
 <form className="grid gap-4" onSubmit={async e=>{
 e.preventDefault();setBusy(true);
 try{const res=await linkDoctor(member.id,current?.id??null,String(new FormData(e.currentTarget).get('doctor'))||null);
 if(res.ok){setOpen(false);router.refresh()}else setMsg(res.message)}catch{setMsg('권한 변경 결과를 확인하세요.')}finally{setBusy(false)}
 }}>
 <select aria-label="연결할 의료진" name="doctor" defaultValue={current?.id??''} className="rounded border p-2"><option value="">연결 없음 · 권한 해제</option>
 {choices.map(d=><option value={d.id} key={d.id} disabled={d.status!=='active'&&!!d.status||!!d.user_id&&d.user_id!==member.id}>{d.name}{d.status&&d.status!=='active'?' (비활성)':''}{d.user_id&&d.user_id!==member.id?' (연결됨)':''}</option>)}</select>
 <p role="alert">{msg}</p><Button disabled={busy}>저장</Button></form></DialogContent></Dialog>
}
