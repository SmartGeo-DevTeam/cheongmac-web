'use client';
import DatePicker from './date-picker';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Label} from '@/app/_components/shadcn/label';
import {Textarea} from '@/app/_components/shadcn/textarea';
import {Switch} from '@/app/_components/shadcn/switch';
import {Table,TableHeader,TableBody,TableHead,TableRow,TableCell} from '@/app/_components/shadcn/table';
import {Dialog,DialogTitle,DialogHeader,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import {imageUrl,sections,type AcademicPost,type Section} from '@/app/_lib/admin/common/academics/model';
import {saveAcademic} from '@/app/_lib/admin/common/academics/actions';
import AdminEditDialogContent from './edit-dialog-content';
import {OrderCell} from './order-buttons';
import DeleteItem from './delete-item';

const fmt=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
function photo(row:AcademicPost){
 return row.image_path?<img className="h-14 w-24 rounded border object-cover" src={imageUrl(row.image_path,true)} alt={row.alt||row.title}/>:'—';
}
export default function AcademicTable({section,rows,doctors=[]}:{section:Section;rows:AcademicPost[];doctors?:{id:string;name:string}[]}){
 const router=useRouter(),conference=section==='conferences';
 const [edit,open]=useState<AcademicPost|null>(),[q,search]=useState(''),[page,setPage]=useState(1);
 const [busy,setBusy]=useState(false),[pending,start]=useTransition();
 const filtered=rows.filter(r=>[r.title,r.description,r.organization,r.speaker,r.award,r.event_date].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 const last=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(last,page);
 const headers=['No.','일자','이미지','제목 및 내용',...(conference?['발표자','수상 내역']:[]),'상단 노출 순서','관리','생성 일시','최종 편집 일시'];
 const hint='수정에서 상단 노출을 설정할 수 있습니다.';
 const heroes=rows.filter(r=>r.is_hero);
 function order(row:AcademicPost){
  const i=heroes.indexOf(row);
  function move(delta:number){
   const neighbor=heroes[i+delta];
   if(!neighbor)return;
   const f=request(row,delta<0?'up':'down');
   f.set('neighbor',neighbor.id);f.set('neighbor_version',neighbor.updated_at);
   void submit(f);
  }
  return <OrderCell index={i} count={heroes.length} disabled={busy||pending} label={row.title} onMove={move}/>;
 }
 function request(row:AcademicPost,op:string){
  const f=new FormData();
  f.set('id',row.id);f.set('updated_at',row.updated_at);f.set('section',section);f.set('operation',op);
  return f;
 }
 async function submit(f:FormData){
  if(busy||pending)return;
  setBusy(true);
  try{
   const result=await saveAcademic(f);
   if(!result.ok){toast.error(result.message);return;}
   toast.success(result.message);open(undefined);start(()=>router.refresh());
  }catch{toast.error('저장 결과를 확인할 수 없습니다. 새로고침해 주세요.');}
  finally{setBusy(false);}
 }
 return <section className="min-w-0 space-y-5"><Toaster/>
  <h1 className="text-2xl font-semibold">{sections[section]}</h1>
  <div className="flex flex-wrap items-center gap-2">
   <Input className="max-w-sm" placeholder={sections[section]+' 검색...'} value={q} onChange={e=>{search(e.target.value);setPage(1);}}/>
   <Button variant="outline" onClick={()=>{search('');setPage(1);}}>초기화</Button>
   <Button className="ml-auto" onClick={()=>open(null)}>등록</Button>
  </div>
  <p className="text-sm text-cm-muted-foreground">{hint}</p>
  <div className="overflow-hidden rounded-md border"><Table>
   <TableHeader><TableRow>{headers.map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
   <TableBody>{filtered.slice((current-1)*10,current*10).map((r,i)=><TableRow key={r.id} className={r.is_hero?"bg-teal-50 hover:bg-teal-100/80":"bg-white hover:bg-white"}>
    <TableCell>{(current-1)*10+i+1}.</TableCell>
    <TableCell>{r.event_date||"일자 미지정"}</TableCell><TableCell>{photo(r)}</TableCell>
    <TableCell className="min-w-60 max-w-96 whitespace-normal"><strong>{r.title}</strong><p className="line-clamp-2 text-cm-muted-foreground">{r.description}</p></TableCell>
    {conference?<><TableCell>{r.speaker||'—'}</TableCell><TableCell>{r.award||'—'}</TableCell></>:null}
    <TableCell className="w-px">{order(r)}</TableCell>
    <TableCell><Button size="sm" variant="outline" disabled={busy||pending} onClick={()=>open(r)}>수정</Button>
     <DeleteItem label={r.title} onDelete={()=>saveAcademic(request(r,'delete'))}/></TableCell>
    <TableCell>{fmt.format(new Date(r.created_at))}</TableCell><TableCell>{fmt.format(new Date(r.updated_at))}</TableCell>
   </TableRow>)}
   {!filtered.length&&<TableRow><TableCell className="h-24 text-center" colSpan={headers.length}>검색 결과가 없습니다.</TableCell></TableRow>}
   </TableBody></Table></div>
  <div className="flex items-center gap-3 text-sm"><span className="mr-auto">총 {filtered.length}건</span>
   <Button variant="outline" size="sm" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button>{current} / {last}
   <Button variant="outline" size="sm" disabled={current===last} onClick={()=>setPage(current+1)}>다음</Button></div>
  <Dialog open={edit!==undefined} onOpenChange={v=>{if(!busy&&!v)open(undefined);}}>
   <AdminEditDialogContent calendar><DialogHeader><DialogTitle>{sections[section]} {edit?'수정':'등록'}</DialogTitle>
    <DialogDescription>{hint}</DialogDescription></DialogHeader>
    <form className="grid gap-5" key={edit?.id??'new'} onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget));}}>
     <input type="hidden" name="section" value={section}/><input type="hidden" name="operation" value="save"/>
     <input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
     <div className="grid gap-2"><Label htmlFor="image">대표 이미지{conference?' (선택)':''}</Label>{edit?.image_path&&photo(edit)}
      <Input type="file" name="image" id="image" required={!conference&&!edit?.image_path} accept="image/png,image/jpeg,image/webp"/></div>
     <div className="grid gap-2"><Label htmlFor="alt">이미지 설명</Label><Input id="alt" name="alt" maxLength={250} defaultValue={edit?.alt}/></div>
     <div className="grid gap-2"><Label htmlFor="event_date">일자</Label><DatePicker name="event_date" initial={edit?.event_date} required={edit?.event_date!==null}/>
      {edit?.event_date===null&&<p className="text-xs">일자를 입력하면 연도별 목록에도 표시됩니다.</p>}</div>
     <div className="grid gap-2"><Label htmlFor="title">제목</Label><Input required id="title" name="title" maxLength={250} defaultValue={edit?.title}/></div>
     {conference&&<div className="grid gap-2"><Label htmlFor="speaker_id">발표자</Label>
      <select id="speaker_id" name="speaker_id" className="h-9 rounded-md border bg-cm-background px-3 text-sm" defaultValue={edit?.speaker_id||(edit?.speaker?'legacy':'')}>
       <option value="">미지정</option>
       {edit?.speaker&&!edit.speaker_id&&<option value="legacy">{edit.speaker} (기존 표기)</option>}
       {edit?.speaker_id&&!doctors.some(d=>d.id===edit.speaker_id)&&<option value={edit.speaker_id}>{edit.speaker} (기존)</option>}
       {doctors.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
      </select></div>}
     {(conference?(['award'] as const):(['organization'] as const)).map(k=><div key={k} className="grid gap-2">
      <Label htmlFor={k}>{{speaker:'발표자',award:'수상 내역',organization:'기관명'}[k]}</Label><Input id={k} name={k} maxLength={200} defaultValue={edit?.[k]}/></div>)}
     <div className="grid gap-2"><Label htmlFor="description">내용</Label><Textarea required id="description" name="description" maxLength={5000} defaultValue={edit?.description}/></div>
     <Label><Switch name="is_hero" defaultChecked={edit?.is_hero??false}/>상단 히어로 노출</Label>
     <DialogFooter><Button disabled={busy} type="submit">저장</Button></DialogFooter>
    </form>
   </AdminEditDialogContent>
  </Dialog>
 </section>;
}
