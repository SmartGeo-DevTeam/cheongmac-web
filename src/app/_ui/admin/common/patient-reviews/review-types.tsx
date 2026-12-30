'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Dialog,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import {Table,TableHead,TableHeader,TableBody,TableRow,TableCell} from '@/app/_components/shadcn/table';
import Edit from '@/app/_components/admin/edit-dialog-content';
import PositionBadge,{themes} from '@/app/_components/admin/position-badge';
import DeleteItem from '@/app/_components/admin/delete-item';
import {kinds,type ReviewType} from '@/app/_lib/admin/common/patient-reviews/model';
import {saveReviewType} from '@/app/_lib/admin/common/patient-reviews/actions';
const time=(s:string)=>new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
export default function ReviewTypes({types}:{types:ReviewType[]}){
 const [edit,open]=useState<ReviewType|null>(),[busy,setBusy]=useState(false),[q,search]=useState('');
 const router=useRouter();
 async function save(f:FormData){
  setBusy(true);
  try{const r=await saveReviewType(f);if(!r.ok)return toast.error(r.message);
   open(undefined);router.refresh();toast.success(r.message);
  }catch{toast.error('저장 결과를 확인해 주세요.')}finally{setBusy(false)}
 }
 return <div className="space-y-4"><Toaster/>
 <div className="flex gap-2"><Input className="max-w-sm" placeholder="치료유형 검색" value={q} onChange={e=>search(e.target.value)}/><Button variant="outline" onClick={()=>search('')}>초기화</Button><Button className="ml-auto" onClick={()=>open(null)}>등록</Button></div>
 <div className="overflow-hidden rounded-md border"><Table><TableHeader><TableRow>{['No.','치료유형','입력 형식','관리','생성 일시','최종 편집 일시'].map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
 <TableBody>{types.filter(t=>t.name.includes(q.trim())).map((t,i)=><TableRow key={t.code}>
 <TableCell>{i+1}.</TableCell><TableCell><PositionBadge name={t.name} color={t.color}/></TableCell><TableCell>{kinds[t.kind]}</TableCell>
 <TableCell><Button variant="outline" size="sm" onClick={()=>open(t)}>수정</Button>
 {t.code!==t.kind&&<DeleteItem label={t.name} onDelete={()=>{const f=new FormData();f.set('code',t.code);f.set('updated_at',t.updated_at);f.set('operation','delete');return saveReviewType(f)}}/>}</TableCell>
 <TableCell>{time(t.created_at)}</TableCell><TableCell>{time(t.updated_at)}</TableCell>
 </TableRow>)}</TableBody></Table></div>
 <Dialog open={edit!==undefined} onOpenChange={v=>{if(!busy&&!v)open(undefined)}}><Edit>
 <DialogHeader><DialogTitle>치료유형 {edit?'수정':'등록'}</DialogTitle><DialogDescription>입력 형식은 등록할 때 정합니다. 이름과 배지 색상은 언제든 바꿀 수 있습니다.</DialogDescription></DialogHeader>
 <form key={edit?.code||'new'} className="grid gap-5" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget))}}>
 <input type="hidden" name="code" value={edit?.code||''}/><input type="hidden" name="updated_at" value={edit?.updated_at||''}/>
 <label className="grid gap-2">유형명<Input required maxLength={60} name="name" defaultValue={edit?.name}/></label>
 {!edit&&<label className="grid gap-2">입력 형식<select name="kind" className="rounded border p-2">{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>}
 <fieldset className="grid grid-cols-3 gap-3"><legend className="mb-2">배지 색상</legend>
 {themes.map(([key,color,name])=><label className="flex items-center gap-1" key={key}><input type="radio" name="color" value={color} required defaultChecked={(edit?.color||'#2563eb')===color}/><PositionBadge name={name} color={color}/></label>)}</fieldset>
 <DialogFooter><Button disabled={busy}>저장</Button></DialogFooter></form></Edit></Dialog></div>
}
