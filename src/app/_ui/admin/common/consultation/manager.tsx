'use client';
import {Switch} from '@/app/_components/shadcn/switch';
import Link from 'next/link';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Input} from '@/app/_components/shadcn/input';
import {Button} from '@/app/_components/shadcn/button';
import {Badge} from '@/app/_components/shadcn/badge';
import DeleteItem from '@/app/_components/admin/delete-item';
import type {Row,DoctorChoice} from '@/app/_lib/admin/common/consultation/queries.server';
import {changeQuestion} from '@/app/_lib/admin/common/consultation/actions';
const time=(d:string)=>new Date(d).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
const status=(r:Row)=>r.answered_at?'답변 완료':r.doctor_id?'답변 대기':'미배정';
export default function Manager({rows,choices}:{rows:Row[];choices:DoctorChoice[]}){
 const [q,search]=useState(''),[filter,setFilter]=useState(''),[busy,setBusy]=useState(false);
 const router=useRouter();
 const list=rows.filter(r=>(!filter||filter===status(r))&&[r.title,r.author,r.doctors?.name,r.specialties?.name].join(' ').includes(q.trim()));
 async function update(r:Row,op:'assign'|'hide'|'show',doctor:string|null=null){
  setBusy(true);
  try{const res=await changeQuestion(r.id,r.updated_at,op,doctor);if(res.ok){toast.success(res.message);router.refresh()}else toast.error(res.message)}
  catch{toast.error('저장 여부를 확인하세요.')}finally{setBusy(false)}
 }
 return <section className="min-w-0 space-y-5"><Toaster/>

 <div className="flex flex-wrap gap-2"><select aria-label="답변 상태" className="rounded border px-3" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">전체 상태</option>{['미배정','답변 대기','답변 완료'].map(x=><option key={x}>{x}</option>)}</select>
 <Input className="max-w-sm" value={q} placeholder="제목, 작성자, 진료분야, 의료진 검색" onChange={e=>search(e.target.value)}/><Button variant="outline" onClick={()=>{search('');setFilter('')}}>초기화</Button></div>
 <div className="overflow-x-auto rounded-lg border"><table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-3 [&_th]:p-3"><thead className="bg-cm-muted/40"><tr>
 {['No.','생성 일시','상태','공개 여부','진료분야','제목','작성자','담당 의료진','관리','최종 편집 일시'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody className="divide-y">
 {list.map((r,i)=><tr key={r.id}><td>{i+1}.</td><td>{time(r.created_at)}</td><td><Badge variant={r.answered_at?'green':'secondary'}>{status(r)}</Badge></td><td><label className="inline-flex items-center gap-2" title={r.public_consent?'공개 여부 변경':'작성자가 비공개로 등록한 상담입니다.'}><Switch checked={r.is_public} disabled={busy||!r.public_consent} aria-label={r.title+' 공개 여부'} onCheckedChange={v=>update(r,v?'show':'hide')}/>{r.is_public?'공개':'비공개'}</label></td><td>{r.specialties?.name??'기타'}</td>
 <td className="min-w-52 max-w-96 whitespace-normal"><Link className="hover:underline" href={'/admin/common/consultation/'+r.id}>{r.title}</Link></td><td>{r.author}</td>
 <td>{r.is_demo||r.answered_at?r.doctors?.name??'—':<form className="flex gap-2" key={r.updated_at} onSubmit={e=>{e.preventDefault();void update(r,'assign',String(new FormData(e.currentTarget).get('doctor'))||null)}}>
 <select className="rounded border" aria-label="담당 의료진" name="doctor" defaultValue={r.doctor_id??''}><option value="">미배정</option>{choices.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
 {r.doctor_id&&!choices.some(d=>d.id===r.doctor_id)&&<option value={r.doctor_id} disabled>재배정 필요</option>}</select><Button size="sm" disabled={busy}>배정 저장</Button></form>}</td>
 <td><Button asChild variant="outline" size="sm"><Link href={'/admin/common/consultation/'+r.id}>{r.answered_at?'답변 보기':'답변하기'}</Link></Button><DeleteItem label={r.title} onDelete={()=>changeQuestion(r.id,r.updated_at,'delete')}/></td><td>{time(r.updated_at)}</td></tr>)}
 </tbody></table>{!list.length&&<p className="p-8 text-center">검색 결과가 없습니다.</p>}</div><p>총 {list.length}건</p></section>
}
