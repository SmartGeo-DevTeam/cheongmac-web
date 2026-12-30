'use client';
import {CategoryChoice} from '@/app/_components/admin/choices';
import {createCategory} from '@/app/_lib/admin/common/introduction/actions';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Label} from '@/app/_components/shadcn/label';
import {Textarea} from '@/app/_components/shadcn/textarea';
import {Table,TableHeader,TableBody,TableHead,TableRow,TableCell} from '@/app/_components/shadcn/table';
import {Dialog,DialogTitle,DialogHeader,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import AdminEditDialogContent from './edit-dialog-content';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/app/_components/shadcn/tabs';
import {groups,names,photoUrl,type Entry,type Kind,type PageKey} from '@/app/_lib/admin/common/introduction/model';
import {saveEntry} from '@/app/_lib/admin/common/introduction/actions';
import DeleteItem from './delete-item';
import PositionBadge from './position-badge';
import {OrderCell} from './order-buttons';

import ColorPicker from './color-picker';
import DatePicker from './date-picker';
import AdminImageThumbnail from './image-thumbnail';

function BadgeColor({initial}:{initial?:string}){
 const [color,setColor]=useState(initial||'#2563eb');
 return <div className="grid gap-2">
  <Label htmlFor="badge-color">배지 색상 (HEX)</Label>
  <ColorPicker id="badge-color" color={color} onChange={setColor}/>
  <input type="hidden" name="color" value={color}/>
 </div>;
}
const fmt=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
function picture(path?:string|null){
 return path?<img src={photoUrl(path,true)} alt="" className="h-12 w-20 rounded border object-cover"/>:'—';
}
export default function IntroductionTable({section,rows}:{section:PageKey;rows:Entry[]}){
 const tabs=groups[section];
 return <section className="min-w-0 space-y-5"><Toaster/>
  <h1 className="text-2xl font-semibold">{section==='history'?'연혁':'사회공헌'}</h1>
  <Tabs key={section} defaultValue={tabs[0]}>
   <TabsList className="max-w-full h-auto! flex-wrap">{tabs.map(k=><TabsTrigger key={k} value={k}>{names[k]}</TabsTrigger>)}</TabsList>
   {tabs.map(k=><TabsContent key={k} value={k}><EntryTable kind={k} rows={rows}/></TabsContent>)}
  </Tabs>
 </section>;
}
function EntryTable({kind,rows}:{kind:Kind;rows:Entry[]}){
 const router=useRouter();
 const [edit,open]=useState<Entry|null>(),[q,search]=useState(''),[page,setPage]=useState(1),[filter,setFilter]=useState('');
 const [busy,setBusy]=useState(false),[pending,start]=useTransition();
 const year=kind==='year',era=kind==='era',activity=kind==='activity',group=kind==='group';
 const event=kind==='event',label=names[kind];
 const parent=event?'era':kind==='activity'?'group':null;
 const parents=rows.filter(r=>r.kind===parent);
 const yearOf=(r:Entry)=>rows.find(x=>x.kind==='year'&&x.id===r.parent_id);
 const parentId=(r:Entry)=>event?yearOf(r)?.parent_id:r.parent_id;
 const parentName=(r:Entry)=>parents.find(p=>p.id===parentId(r))?.title;
 const ordered=activity||group;
 const all=rows.filter(r=>r.kind===kind);

 if(kind==='activity')all.sort((a,b)=>parents.findIndex(p=>p.id===a.parent_id)-parents.findIndex(p=>p.id===b.parent_id));

 const filtered=all.filter(r=>(!filter||parentId(r)===filter)&&[r.title,r.period,r.reference_date,r.description,parentName(r)].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 const last=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(last,page);
 const heads=['No.',...(year?['연도','대표 이미지']:event?['기준일','내용']:era?['제목','기간','이미지 미리보기','내용']:activity?['구분','일자','이미지','제목']:['구분','내용']),...(ordered?['노출 순서']:[]),'관리','생성 일시','최종 편집 일시'];
 const pill=(r?:Entry)=>r?<PositionBadge color={r.color} name={r.title}/>:<span className="text-cm-muted-foreground">미지정</span>;
 const selectStyle='h-9 rounded-md border bg-cm-background px-3 text-sm';
 async function submit(f:FormData){
  if(busy||pending)return;
  if(event&&f.get('operation')==='save'&&!f.get('reference_date')){toast.error('기준일을 선택해 주세요.');return;}
  setBusy(true);
  try{
   const result=await saveEntry(f);
   if(!result.ok){toast.error(result.message);return;}
   toast.success(result.message);open(undefined);start(()=>router.refresh());
  }catch{toast.error('저장 결과를 확인할 수 없습니다. 새로고침해 주세요.');}
  finally{setBusy(false);}
 }
 function order(row:Entry){
  const siblings=all.filter(r=>r.parent_id===row.parent_id);
  const index=siblings.findIndex(r=>r.id===row.id);
  function move(direction:-1|1){
   const neighbor=siblings[index+direction];
   if(!neighbor)return;
   const f=new FormData();
   f.set('kind',kind);f.set('id',row.id);f.set('updated_at',row.updated_at);
   f.set('operation',direction<0?'up':'down');f.set('neighbor',neighbor.id);f.set('neighbor_version',neighbor.updated_at);
   void submit(f);
  }
  return <OrderCell index={index} count={siblings.length} disabled={busy||pending} label={row.title} onMove={move}/>;
 }
 function upload(key:'image_path'|'desktop_path',title:string){
  return <div className="grid gap-2"><Label htmlFor={key}>{title}</Label>
   {edit?.[key]&&picture(edit[key])}
   <Input name={key} id={key} type="file" accept="image/png,image/jpeg,image/webp" required={!year&&!edit?.[key]}/>
  </div>;
 }
 return <div className="mt-3 min-w-0 space-y-4">
  <div className="flex flex-wrap gap-2">
   {parent&&<select aria-label={names[parent]+' 필터'} className={selectStyle} value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}>
    <option value="">전체 {names[parent]}</option>{parents.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
   </select>}
   <Input className="max-w-sm" placeholder={label+' 검색'} value={q} onChange={e=>{search(e.target.value);setPage(1);}}/>
   <Button variant="outline" onClick={()=>{search('');setFilter('');setPage(1);}}>초기화</Button>
   {<Button className="ml-auto" disabled={pending} onClick={()=>open(null)}>등록</Button>}
  </div>
  
  <div className="overflow-hidden rounded-md border"><Table>
   <TableHeader><TableRow>{heads.map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
   <TableBody>{filtered.slice((current-1)*10,current*10).map((r,i)=><TableRow key={r.id}>
    <TableCell>{(current-1)*10+i+1}.</TableCell>
    {(year||era||group)&&<TableCell>{pill(r)}</TableCell>}
    {activity&&<TableCell>{pill(parents.find(x=>x.id===parentId(r)))}</TableCell>}
    
    {(event||activity||era)&&<TableCell>{era?r.period||'미지정':r.reference_date||'—'}</TableCell>}
    {era&&<TableCell className="w-px"><div className="flex items-end gap-2">
     <AdminImageThumbnail path={r.desktop_path} label="PC" className="size-10"/>
     <AdminImageThumbnail path={r.image_path} label="모바일" className="size-10"/>
    </div></TableCell>}
    {(activity||year)&&<TableCell>{picture(r.image_path)}</TableCell>}
    {activity&&<TableCell>{r.title}</TableCell>}
    {!activity&&!year&&<TableCell className="min-w-60 max-w-96 whitespace-normal"><p className="line-clamp-3 whitespace-pre-line">{r.description}</p></TableCell>}
    {ordered&&<TableCell className="w-px">{order(r)}</TableCell>}
    <TableCell><Button size="sm" variant="outline" onClick={()=>open(r)} disabled={pending}>수정</Button>
     <DeleteItem label={event?(r.description||'').slice(0,60):r.title} blocked={rows.some(x=>x.parent_id===r.id)?'연결된 항목을 먼저 이동하거나 삭제해 주세요.':undefined} onDelete={()=>{
      const f=new FormData();f.set('kind',kind);f.set('id',r.id);f.set('updated_at',r.updated_at);f.set('operation','delete');return saveEntry(f);
     }}/>
    </TableCell>
    <TableCell>{fmt.format(new Date(r.created_at))}</TableCell><TableCell>{fmt.format(new Date(r.updated_at))}</TableCell>
   </TableRow>)}
   {!filtered.length&&<TableRow><TableCell className="h-24 text-center" colSpan={heads.length}>검색 결과가 없습니다.</TableCell></TableRow>}
   </TableBody>
  </Table></div>
  <div className="flex items-center gap-3 text-sm"><span className="mr-auto">총 {filtered.length}건</span>
   <Button variant="outline" size="sm" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button>{current} / {last}
   <Button variant="outline" size="sm" disabled={current===last} onClick={()=>setPage(current+1)}>다음</Button>
  </div>
  <Dialog open={edit!==undefined} onOpenChange={v=>{if(!busy&&!v)open(undefined);}}>
   <AdminEditDialogContent calendar={event}><DialogHeader><DialogTitle>{event?'연혁':label} {edit?'수정':'등록'}</DialogTitle>
    <DialogDescription>{event?'기준일에 따라 연도와 시기가 자동으로 연결됩니다. 시기가 미지정이면 시기 탭에서 연도를 선택하세요.':year?'연도를 변경하면 연결된 연혁의 기준일도 같은 연도로 변경됩니다.':era?'선택한 연도로 기간을 계산합니다. 다른 시기에 속한 연도는 기존 시기에서 먼저 해제하세요.':activity?'일자를 지정한 항목 중 최신 7건은 최근 소식에도 표시됩니다.':'구분명과 색상을 설정하세요.'}</DialogDescription>
   </DialogHeader>
   <form className="grid gap-5" key={edit?.id??'new'} onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget));}}>
    <input type="hidden" name="kind" value={kind}/><input type="hidden" name="operation" value="save"/>
    <input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
    {era&&<fieldset className="flex flex-wrap gap-3"><legend className="mb-2 text-sm font-medium">연도 선택</legend>
     {rows.filter(y=>y.kind==='year').map(y=><label key={y.id} className="flex items-center gap-1 has-disabled:opacity-40">
      <input type="checkbox" name="years" value={y.id} disabled={!!y.parent_id&&y.parent_id!==edit?.id} defaultChecked={!!edit&&y.parent_id===edit.id}/>{pill(y)}
     </label>)}</fieldset>}
    {era&&<>{upload('desktop_path','PC 배경')}{upload('image_path','모바일 배경')}</>}
    {year&&<>{upload('image_path','대표 이미지 (선택)')}
     <div className="grid gap-2"><Label htmlFor="year">연도</Label>
     <Input id="year" name="year" inputMode="numeric" required pattern="[1-9][0-9]{3}" maxLength={4} placeholder="2026" defaultValue={edit?.title}/></div></>}
    {activity&&<CategoryChoice field="parent_id" busy={busy} initial={edit?.parent_id||filter} items={parents.map(x=>({id:x.id,name:x.title}))} create={createCategory}/>}
    {event&&<div className="grid gap-2"><Label htmlFor="reference_date">기준일</Label><DatePicker name="reference_date" initial={edit?.reference_date}/></div>}
    {activity&&<div className="grid gap-2"><Label htmlFor="reference_date">일자</Label>
     <Input type="date" required={!edit||!!edit.reference_date} name="reference_date" id="reference_date" defaultValue={edit?.reference_date||''}/></div>}
    {!year&&!event&&<div className="grid gap-2"><Label htmlFor="title">{group?'구분명':'제목'}</Label><Input name="title" id="title" required maxLength={group?40:250} defaultValue={edit?.title}/></div>}
    {!activity&&!year&&<div className="grid gap-2"><Label htmlFor="description">내용</Label>
     <Textarea name="description" id="description" required={era||event} maxLength={30000} defaultValue={edit?.description||''}/></div>}
    {activity&&upload('image_path','이미지')}
    {!event&&!activity&&<BadgeColor initial={edit?.color}/>}
    <DialogFooter><Button type="submit" disabled={busy||pending}>저장</Button></DialogFooter>
   </form></AdminEditDialogContent>
  </Dialog>
 </div>;
}
