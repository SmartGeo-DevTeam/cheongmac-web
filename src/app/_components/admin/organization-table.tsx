'use client';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Textarea} from '@/app/_components/shadcn/textarea';
import {Label} from '@/app/_components/shadcn/label';
import {Badge} from '@/app/_components/shadcn/badge';
import {Dialog,DialogTitle,DialogDescription,DialogHeader,DialogFooter} from '@/app/_components/shadcn/dialog';
import {Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from '@/app/_components/shadcn/table';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/app/_components/shadcn/select';
import AdminEditDialogContent from './edit-dialog-content';
import DeleteItem from './delete-item';
import {asset,type PartnerKind,type Organization} from '@/app/_lib/admin/common/organizations/model';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/app/_components/shadcn/tabs';
import PositionBadge,{themes} from './position-badge';
import {saveOrganization,savePartnerKind} from '@/app/_lib/admin/common/organizations/actions';
const fmt=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
function Logo({path,name}:{path:string|null;name:string}){
 return path?<img src={asset(path,true)} alt={name} className="h-12 w-24 rounded border bg-white object-contain p-1"/>:'—';
}
type Props={rows:Organization[];press:boolean;kinds?:PartnerKind[]};
export default function OrganizationTable(props:Props){
 return <section className="min-w-0 space-y-4"><Toaster/>
  <h1 className="text-2xl font-semibold">{props.press?'언론사':'의료협약병원'}</h1>
  {props.press?<Organizations {...props}/>:<Tabs defaultValue="list" className="gap-5">
   <TabsList className="max-w-full h-auto! flex-wrap"><TabsTrigger value="list">의료협약병원 목록</TabsTrigger><TabsTrigger value="kind">구분</TabsTrigger></TabsList>
   <TabsContent value="list" className="min-w-0"><Organizations {...props}/></TabsContent>
   <TabsContent value="kind" className="min-w-0"><KindTable {...props}/></TabsContent>
  </Tabs>}
 </section>;
}
function Organizations({rows,press,kinds=[]}:Props){
 const options=kinds.map(k=><SelectItem key={k.code} value={k.code}>{k.name}</SelectItem>);
 const byCode=new Map(kinds.map(k=>[k.code,k]));
 const title=press?'언론사':'의료협약병원',router=useRouter();
 const [q,search]=useState(''),[filter,setFilter]=useState('all'),[page,setPage]=useState(1);
 const [edit,open]=useState<Organization|null|undefined>(),[busy,setBusy]=useState(false);
 const filtered=rows.filter(r=>(filter==='all'||filter===r.kind)&&[r.name,r.phone,r.description,...r.tags].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 const last=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(last,page);
 const headers=['No.',...press?[]:['구분'],'로고','이름',...press?[]:['협약내용','전화번호','태그','웹사이트'],'관리','생성 일시','최종 편집 일시'];
 async function save(form:FormData){
  setBusy(true);
  try{
   const res=await saveOrganization(form);
   if(!res.ok){toast.error(res.message);return;}
   toast.success(res.message);open(undefined);router.refresh();
  }catch{toast.error('저장하지 못했습니다.');}finally{setBusy(false);}
 }
 function image(key:'logo_path'|'photo_path',label:string){
  return <div className="grid gap-2"><Label htmlFor={key}>{label}</Label>
   {edit?.[key]&&<div className="flex items-center gap-3"><Logo path={edit[key]} name={edit.name}/>
    <label className="flex gap-2 text-sm"><input type="checkbox" name={'remove_'+key}/>기존 이미지 삭제</label></div>}
   <Input id={key} name={key} type="file" accept="image/png,image/jpeg,image/webp"/></div>;
 }
 return <section className="min-w-0 space-y-4">
  <div className="flex flex-wrap items-center gap-2">
   {!press&&<Select value={filter} onValueChange={v=>{setFilter(v);setPage(1);}}>
    <SelectTrigger aria-label="구분 필터"><SelectValue/></SelectTrigger>
    <SelectContent><SelectItem value="all">전체 보기</SelectItem>{options}</SelectContent>
   </Select>}
   <Input className="max-w-sm" value={q} placeholder={press?'언론사 검색...':'기관명, 협약내용, 전화번호, 태그 검색...'} onChange={e=>{search(e.target.value);setPage(1);}}/>
   <Button variant="outline" onClick={()=>{search('');setFilter('all');setPage(1);}}>초기화</Button>
   <Button className="ml-auto" disabled={!press&&!kinds.length} onClick={()=>open(null)}>등록</Button>
  </div>
  <div className="overflow-hidden rounded-md border"><Table>
   <TableHeader><TableRow>{headers.map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
   <TableBody>{filtered.slice((current-1)*10,current*10).map((r,i)=><TableRow key={r.id}>
    <TableCell>{(current-1)*10+i+1}.</TableCell>
    {!press&&<TableCell><PositionBadge color={byCode.get(r.kind)?.color} name={byCode.get(r.kind)?.name??'—'}/></TableCell>}
    <TableCell><Logo path={r.logo_path} name={r.name}/></TableCell><TableCell>{r.name}</TableCell>
    {!press&&<><TableCell className="max-w-60 truncate" title={r.description}>{r.description||'—'}</TableCell>
     <TableCell>{r.phone||'—'}</TableCell><TableCell className="max-w-64 whitespace-normal">{r.tags.map(t=><Badge variant="secondary" key={t} className="mr-1">{t}</Badge>)}</TableCell>
     <TableCell>{r.website?<a href={r.website} target="_blank" rel="noopener noreferrer" className="underline">바로가기</a>:'—'}</TableCell></>}
    <TableCell><Button size="sm" variant="outline" onClick={()=>open(r)}>수정</Button>
     <DeleteItem label={r.name} onDelete={()=>{const f=new FormData();f.set('operation','delete');f.set('id',r.id);f.set('updated_at',r.updated_at);return saveOrganization(f);}}/></TableCell>
    <TableCell>{fmt.format(new Date(r.created_at))}</TableCell><TableCell>{fmt.format(new Date(r.updated_at))}</TableCell>
   </TableRow>)}
   {!filtered.length&&<TableRow><TableCell colSpan={headers.length} className="h-24 text-center">검색 결과가 없습니다.</TableCell></TableRow>}
   </TableBody></Table></div>
  <div className="flex items-center gap-2 text-sm"><span className="mr-auto">총 {filtered.length}건</span>
   <Button size="sm" variant="outline" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button>{current} / {last}
   <Button size="sm" variant="outline" disabled={current===last} onClick={()=>setPage(current+1)}>다음</Button></div>
  <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)open(undefined);}}>
   <AdminEditDialogContent><DialogHeader><DialogTitle>{title} {edit?'수정':'등록'}</DialogTitle>
    <DialogDescription>{press?'변경한 이름과 로고가 연결된 소식에 반영됩니다.':'메인 로고와 협약기관 안내에 함께 반영됩니다.'}</DialogDescription></DialogHeader>
    <form key={edit?.id??'new'} className="grid gap-5" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget));}}>
     <input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
     {!press&&<>{image('logo_path','로고')}{image('photo_path','커버 이미지 (선택)')}</>}
     {press?<input type="hidden" name="kind" value="press"/>:<div className="grid gap-2"><Label htmlFor="kind">구분</Label>
      <Select name="kind" defaultValue={edit?.kind??kinds[0]?.code}><SelectTrigger id="kind" className="w-full"><SelectValue/></SelectTrigger>
      <SelectContent>{options}</SelectContent></Select></div>}
     <div className="grid gap-2"><Label htmlFor="name">{press?'언론사 이름':'기관명'}</Label><Input name="name" id="name" required maxLength={120} defaultValue={edit?.name}/></div>
     {press&&image('logo_path','로고')}
     {!press&&<>

      <div className="grid gap-2"><Label htmlFor="description">협약내용</Label><Textarea id="description" name="description" maxLength={1000} defaultValue={edit?.description}/></div>
      <div className="grid gap-2"><Label htmlFor="phone">전화번호</Label><Input type="tel" id="phone" name="phone" maxLength={60} defaultValue={edit?.phone}/></div>
      <div className="grid gap-2"><Label htmlFor="tags">태그 (쉼표로 구분)</Label><Input name="tags" id="tags" placeholder="진료협력, 의료전달체계" defaultValue={edit?.tags.join(', ')}/></div>
      <div className="grid gap-2"><Label htmlFor="website">웹사이트 주소 (선택)</Label><Input type="url" name="website" id="website" placeholder="https://" maxLength={2000} defaultValue={edit?.website??''}/></div>
     </>}
     <DialogFooter><Button type="submit" disabled={busy}>{busy?'저장 중':'저장'}</Button></DialogFooter>
    </form>
   </AdminEditDialogContent>
  </Dialog>
 </section>;
}

function KindTable({rows,kinds=[]}:Props){
 const router=useRouter();
 const [edit,open]=useState<PartnerKind|null|undefined>();
 const [busy,setBusy]=useState(false),[q,search]=useState('');
 const filtered=kinds.filter(k=>k.name.toLowerCase().includes(q.trim().toLowerCase()));
 async function save(form:FormData){
  setBusy(true);
  try{
   const res=await savePartnerKind(form);
   if(!res.ok)return toast.error(res.message);
   toast.success(res.message);open(undefined);router.refresh();
  }catch{toast.error('저장하지 못했습니다.');}finally{setBusy(false);}
 }
 return <div className="space-y-4">
  <div className="flex gap-2"><Input className="max-w-sm" placeholder="구분 검색..." value={q} onChange={e=>search(e.target.value)}/>
   <Button variant="outline" onClick={()=>search('')}>초기화</Button><Button className="ml-auto" onClick={()=>open(null)}>등록</Button></div>
  <div className="overflow-hidden rounded-md border"><Table>
   <TableHeader><TableRow>{['No.','구분','관련 기관 수','관련 기관','관리','생성 일시','최종 편집 일시'].map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
   <TableBody>{filtered.map((k,i)=>{
    const linked=rows.filter(r=>r.kind===k.code);
    return <TableRow key={k.code}><TableCell>{i+1}.</TableCell><TableCell><PositionBadge {...k}/></TableCell>
     <TableCell>{linked.length}곳</TableCell><TableCell className="max-w-96 whitespace-normal">{linked.map(r=>r.name).join(', ')||'—'}</TableCell>
     <TableCell><Button variant="outline" size="sm" onClick={()=>open(k)}>수정</Button>
      <DeleteItem label={k.name} blocked={linked.length?'연결된 기관의 구분을 먼저 변경해 주세요.':undefined} onDelete={()=>{
       const f=new FormData();f.set('operation','delete');f.set('code',k.code);f.set('updated_at',k.updated_at);return savePartnerKind(f);
      }}/></TableCell>
     <TableCell>{fmt.format(new Date(k.created_at))}</TableCell><TableCell>{fmt.format(new Date(k.updated_at))}</TableCell></TableRow>;
   })}</TableBody></Table></div>
  <p className="text-sm">총 {filtered.length}건</p>
  <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)open(undefined);}}>
   <AdminEditDialogContent><DialogHeader><DialogTitle>구분 {edit?'수정':'등록'}</DialogTitle>
    <DialogDescription>구분명은 연결된 모든 기관과 협약기관 안내에 반영됩니다.</DialogDescription></DialogHeader>
    <form key={edit?.code??'new'} className="grid gap-5" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget));}}>
     <input type="hidden" name="code" value={edit?.code??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
     <Label htmlFor="kind-name">구분명</Label><Input id="kind-name" name="name" required maxLength={50} defaultValue={edit?.name}/>
     <fieldset><legend className="mb-2 text-sm font-medium">구분 색상</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {themes.map(([key,color,name])=><label key={key} className="cursor-pointer rounded border p-1 text-center has-checked:ring-2 focus-within:ring-2">
       <input className="sr-only" type="radio" name="color" value={color} defaultChecked={color===(edit?.color??themes[0][1])}/><PositionBadge name={name} color={color}/></label>)}
     </div></fieldset>
     <DialogFooter><Button disabled={busy} type="submit">저장</Button></DialogFooter>
    </form>
   </AdminEditDialogContent>
  </Dialog>
 </div>;
}
