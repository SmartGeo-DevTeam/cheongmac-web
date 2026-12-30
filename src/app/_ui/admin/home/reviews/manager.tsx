'use client';
import {Toaster} from '@/app/_components/shadcn/sonner';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Input } from '@/app/_components/shadcn/input';
import { Button } from '@/app/_components/shadcn/button';
import { Switch } from '@/app/_components/shadcn/switch';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogFooter} from '@/app/_components/shadcn/dialog';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import { setHomeReview } from '@/app/_lib/admin/home/review-actions';
import type { ReviewRow } from '@/app/_lib/admin/common/patient-reviews/model';
export default function HomeReviewManager({rows}:{rows:ReviewRow[]}){
 const router=useRouter(),[q,setQ]=useState(''),[busy,setBusy]=useState(''),[edit,setEdit]=useState<ReviewRow|null>(null),[visible,setVisible]=useState(false);
 const active=rows.filter(r=>r.home_motion_order!==null);
 const used=new Set(active.map(r=>r.home_motion_order));let nextOrder=1;while(used.has(nextOrder))nextOrder++;
 async function save(r:ReviewRow,order:number|null){
  setBusy(r.id);try{const result=await setHomeReview(r.id,r.updated_at,order);if(result.ok){toast.success(result.message);setEdit(null);router.refresh();}else toast.error(result.message);}catch{toast.error('저장하지 못했습니다.');}finally{setBusy('');}
 }
 const filtered=rows.filter(r=>[r.display_name,r.title,r.specialty?.name].join(' ').toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>(a.home_motion_order??99999)-(b.home_motion_order??99999));
 const [page,setPage]=useState(1),pages=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(page,pages);
 return <section className="min-w-0"><Toaster/><h1 className="text-2xl font-semibold">치료 후기</h1><p className="mt-2 text-sm text-cm-muted-foreground">GIF·PNG를 등록한 후기를 선택하면 로그인한 회원에게 표시됩니다.</p><div className="flex items-center py-4"><Input className="h-8 max-w-sm" placeholder="환자 성함, 제목, 진료분야 검색" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/></div><div className="overflow-x-auto rounded-md border"><Table><TableHeader><TableRow>{['No.','대표 이미지','제목','환자명','메인페이지 노출 여부','관리','생성 일시','최종 편집 일시'].map(h=><TableHead key={h} className={h==='대표 이미지'?'w-px whitespace-nowrap':undefined}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{filtered.slice((current-1)*10,current*10).map((r,i)=><TableRow key={r.id} className={r.home_motion_order!=null?'bg-white':'bg-gray-100'}><TableCell>{(current-1)*10+i+1}.</TableCell><TableCell className="w-px whitespace-nowrap"><AdminImageThumbnail path={r.image_path??r.motion_path??r.before_path} label="대표 이미지" className="size-12"/></TableCell>
 <TableCell className="max-w-72 whitespace-normal">{r.title}</TableCell><TableCell>{r.display_name}</TableCell>
 <TableCell><Badge variant={r.home_motion_order!=null?'default':'secondary'}>{r.home_motion_order!=null?'노출':'비노출'}</Badge></TableCell>
 <TableCell><Button variant="outline" size="sm" onClick={()=>{setEdit(r);setVisible(r.home_motion_order!=null);}}>수정</Button></TableCell>
 <TableCell>{fmt(r.created_at)}</TableCell><TableCell>{fmt(r.updated_at)}</TableCell></TableRow>)}{!filtered.length&&<TableRow><TableCell colSpan={8} className="h-24 text-center">검색 결과가 없습니다.</TableCell></TableRow>}</TableBody></Table></div><div className="flex items-center justify-between py-4"><span className="text-sm text-cm-muted-foreground">총 {filtered.length}개</span><div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button><span className="text-sm">{current} / {pages}</span><Button variant="outline" size="sm" disabled={current===pages} onClick={()=>setPage(current+1)}>다음</Button></div></div>
<Dialog open={!!edit} onOpenChange={v=>{if(!v&&!busy)setEdit(null);}}>
 {edit&&<DialogContent><DialogHeader><DialogTitle>치료 후기 수정</DialogTitle>
 <DialogDescription>{edit.title} · {edit.display_name}</DialogDescription></DialogHeader>
 {edit.motion_path?<AdminImageThumbnail path={edit.motion_path} label="메인페이지 이미지" className="size-24"/>:<p className="text-sm">후기 편집에서 메인페이지용 GIF 또는 PNG를 먼저 등록해 주세요.</p>}
 <label className="flex items-center gap-3 text-sm font-medium"><Switch disabled={!!busy||!edit.motion_path} checked={visible} onCheckedChange={setVisible}/>메인페이지 노출</label>
 <form className="grid gap-5" onSubmit={e=>{e.preventDefault();void save(edit,visible?Number(new FormData(e.currentTarget).get('order')):null);}}>
 {visible&&<label className="grid gap-2 text-sm">노출 순서<Input name="order" type="number" min={1} max={10000} required defaultValue={edit.home_motion_order??nextOrder}/></label>}
 <DialogFooter><Button variant="outline" asChild><Link href={'/admin/common/patient-reviews/'+edit.id+'/edit'}>후기 편집</Link></Button>
 <Button type="submit" disabled={!!busy||!edit.motion_path}>저장</Button></DialogFooter></form>
 </DialogContent>}
 </Dialog></section>;}
import { Badge } from '@/app/_components/shadcn/badge';
import { Table,TableHeader,TableRow,TableHead,TableBody,TableCell } from '@/app/_components/shadcn/table';
const fmt=(s:string)=>new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Seoul"}).format(new Date(s));
