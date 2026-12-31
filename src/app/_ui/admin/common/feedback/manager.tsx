'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Input} from '@/app/_components/shadcn/input';
import {Textarea} from '@/app/_components/shadcn/textarea';
import {Button} from '@/app/_components/shadcn/button';
import {Dialog,DialogTitle,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import EditDialog from '@/app/_components/admin/edit-dialog-content';
import DeleteItem from '@/app/_components/admin/delete-item';
import PositionBadge from '@/app/_components/admin/position-badge';
import {manageFeedback,saveCategory} from '@/app/_lib/admin/common/feedback/actions';
import type {Kind} from '@/app/_lib/admin/common/feedback/queries.server';
import {Switch} from '@/app/_components/shadcn/switch';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/app/_components/shadcn/tabs';
import BadgePalette from '@/app/_components/admin/badge-palette';

type Row={id:string;category:Kind['code'];title:string;content:string;name:string;phone:string;doctor_id:string|null;published:boolean;is_demo:boolean;consent:boolean;attachment:boolean;created_at:string;updated_at:string};
const time=(s:string)=>new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
export default function Manager({rows,doctors,kinds}:{rows:Row[];doctors:{id:string;name:string}[];kinds:Kind[]}){
 const [q,search]=useState(''),[tab,setTab]=useState('all'),[page,go]=useState(1);
 const [edit,open]=useState<Row>(),[badge,choose]=useState<Kind>(),[busy,start]=useTransition();
 const router=useRouter();
 const doctor=(r:Row)=>doctors.find(d=>d.id===r.doctor_id)?.name;
 const list=rows.filter(r=>(tab==='all'||tab===r.category)&&[r.title,r.content,r.name,doctor(r)].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 const active=kinds.find(k=>k.code===tab);
 const pages=Math.max(1,Math.ceil(list.length/10)),current=Math.min(page,pages),offset=(current-1)*10;
 function save(task:()=>Promise<{ok:boolean;message:string}>){
  start(async()=>{
   try{
    const result=await task();
    if(!result.ok){toast.error(result.message);return}
    open(undefined);choose(undefined);toast.success(result.message);router.refresh();
   }catch{toast.error('새로고침 후 처리 결과를 확인하세요.')}
  });
 }
 function publish(r:Row,value:boolean){
  if(value&&!window.confirm('아래 제목과 내용이 익명으로 공개됩니다. 개인정보가 없는지 확인하세요.\n\n'+r.title+'\n'+r.content))return;
  const form=new FormData();
  form.set('op',value?'publish':'hide');
  save(()=>manageFeedback(r.id,r.updated_at,form));
 }
 return <section className="min-w-0 space-y-5 text-sm"><Toaster/><h1 className="text-2xl font-semibold">고객의 소리</h1>
 <Tabs className="min-w-0 gap-5" value={tab} onValueChange={v=>{setTab(v);go(1)}}>
 <TabsList className="h-auto! max-w-full flex-wrap">
 <TabsTrigger value="all">전체 보기</TabsTrigger>
 {kinds.map(k=><TabsTrigger key={k.code} value={k.code}>{k.name}</TabsTrigger>)}</TabsList>
 <TabsContent value={tab} key={tab} className="min-w-0 space-y-4">
 <div className="flex gap-2 flex-wrap items-center">
 <Input className="max-w-sm" placeholder="제목, 내용, 작성자, 의료진 검색" value={q} onChange={e=>{search(e.target.value);go(1)}}/>
 <Button variant="outline" onClick={()=>{search('');go(1)}}>초기화</Button>
 {active&&<div className="ml-auto flex items-center gap-3"><PositionBadge name={active.name} color={active.color}/><Button variant="outline" onClick={()=>choose(active)}>분류 수정</Button></div>}</div>
 <div className="overflow-x-auto rounded-lg border"><table className="w-full whitespace-nowrap text-left [&_td]:p-3 [&_th]:p-3 [&_th]:font-medium">
 <thead><tr>{['No.','구분','제목','내용','작성자','관련 의료진','노출 여부','관리','접수 일시','최종 편집 일시'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody className="divide-y">{list.slice(offset,offset+10).map((r,i)=>{
  const kind=kinds.find(k=>k.code===r.category)!;
  const eligible=r.category==='praise'&&(r.consent||r.is_demo);
  return <tr key={r.id}><td>{offset+i+1}.</td><td><PositionBadge name={kind.name} color={kind.color}/></td>
  <td className="min-w-36 max-w-60 whitespace-normal break-words">{r.is_demo?'[예시] ':''}{r.title}</td>
  <td className="min-w-60 max-w-96"><p className="line-clamp-3 whitespace-pre-wrap break-words">{r.content}</p>
  {r.attachment&&<a className="underline" href={'/api/admin/feedback/'+r.id} target="_blank" rel="noopener noreferrer">첨부 이미지</a>}</td>
  <td>{r.name}<div className="text-xs text-cm-muted-foreground">{r.phone}</div></td><td>{doctor(r)||'–'}</td>
  <td><span title={eligible?'홈페이지 노출 여부':'공개 동의한 칭찬 글만 노출할 수 있습니다.'}><Switch aria-label={r.title+' 노출 여부'} disabled={busy||!eligible} checked={r.published} onCheckedChange={v=>publish(r,v)}/></span></td>
  <td><Button size="sm" variant="outline" disabled={busy} onClick={()=>open(r)}>수정</Button><DeleteItem label={r.title} onDelete={()=>manageFeedback(r.id,r.updated_at,null)}/></td>
  <td>{time(r.created_at)}</td><td>{time(r.updated_at)}</td></tr>
 })}</tbody></table>
 {!list.length&&<p className="p-8 text-center">접수 내역이 없습니다.</p>}</div>
 <div className="flex items-center gap-3">총 {list.length}건<Button className="ml-auto" variant="outline" size="sm" disabled={current<=1} onClick={()=>go(current-1)}>이전</Button>{current} / {pages}<Button variant="outline" size="sm" disabled={current>=pages} onClick={()=>go(current+1)}>다음</Button></div>
 </TabsContent></Tabs>
 <Dialog open={!!edit} onOpenChange={v=>{if(!v&&!busy)open(undefined)}}>{edit&&<EditDialog>
 <DialogTitle>고객의 소리 수정</DialogTitle><DialogDescription>{edit.published?'게시 중입니다. 저장하면 제목과 내용이 그대로 공개됩니다. 개인정보를 제외하세요.':'제목과 내용을 수정합니다.'}</DialogDescription>
 <form className="grid gap-5 text-sm [&_label]:grid [&_label]:gap-2" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);save(()=>manageFeedback(edit.id,edit.updated_at,form))}}>
 <input type="hidden" name="op" value="edit"/>
 <label>제목<Input name="title" required maxLength={120} defaultValue={edit.title}/></label>
 <label>내용<Textarea className="min-h-40" name="content" required maxLength={2000} defaultValue={edit.content}/></label>
 <DialogFooter><Button disabled={busy}>저장</Button></DialogFooter>
 </form></EditDialog>}</Dialog>
 <Dialog open={!!badge} onOpenChange={v=>{if(!v&&!busy)choose(undefined)}}>{badge&&<EditDialog>
 <DialogTitle>분류 수정</DialogTitle><DialogDescription>분류명은 고객의 소리 작성 화면에도 반영됩니다.</DialogDescription>
 <form className="grid gap-5" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);save(()=>saveCategory(badge.code,badge.updated_at,form))}}>
 <label className="grid gap-2">분류명<Input name="name" required maxLength={30} defaultValue={badge.name}/></label>
 <BadgePalette initial={badge.color}/><DialogFooter><Button disabled={busy}>저장</Button></DialogFooter>
 </form></EditDialog>}</Dialog></section>
}
