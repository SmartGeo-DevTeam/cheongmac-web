'use client';
import {OrderCell} from '@/app/_components/admin/order-buttons';
import {Toaster} from '@/app/_components/shadcn/sonner';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Label } from '@/app/_components/shadcn/label';
import { Switch } from '@/app/_components/shadcn/switch';
import AdminEditDialogContent from '@/app/_components/admin/edit-dialog-content';
import { Dialog,DialogHeader,DialogFooter,DialogTitle,DialogDescription } from '@/app/_components/shadcn/dialog';
import DeleteItem from '@/app/_components/admin/delete-item';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import { saveSmallBanner } from '@/app/_lib/admin/home/small-banners/actions';
import { legacyBannerPath, type SmallBanner } from '@/app/_lib/admin/home/small-banners/model';
export default function BannerManager({rows}:{rows:SmallBanner[]}){
 const router=useRouter(),[color,setColor]=useState('#FFFFFF'),[edit,setEdit]=useState<SmallBanner|null|undefined>(),[active,setActive]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const count=rows.filter(r=>r.is_active).length;
 const open=(r:SmallBanner|null)=>{setEdit(r);setColor(r?.background_color??'#FFFFFF');setActive(r?.is_active??false);setError('');};
 async function submit(form:FormData){setBusy(true);setError('');try{const ret=await saveSmallBanner(form);if(!ret.ok){setError(ret.message);toast.error(ret.message);return;}toast.success(ret.message);setEdit(undefined);router.refresh();}catch{toast.error('저장하지 못했습니다.');}finally{setBusy(false);}}
 async function remove(r:SmallBanner){const form=new FormData();form.set('id',r.id);form.set('updated_at',r.updated_at);form.set('operation','delete');return saveSmallBanner(form);}
 return <section className="space-y-5"><Toaster/><div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">띠배너</h1><Button onClick={()=>open(null)}>등록</Button></div><p className="text-sm text-cm-muted-foreground">활성화된 배너만 메인페이지에 표시합니다. 최대 3개이며 순서가 작은 배너부터 표시합니다.</p><StripTable busy={busy} submit={submit} rows={rows} onEdit={open} onDelete={remove}/><Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)setEdit(undefined);}}><AdminEditDialogContent><DialogHeader><DialogTitle>띠배너 {edit?'수정':'등록'}</DialogTitle><DialogDescription>제목과 바로가기 문구를 입력하고 우측 하단 이미지를 선택하세요.</DialogDescription></DialogHeader>
 <form key={edit?.id??'new'} className="grid gap-6" onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget));}}>
 <input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
 {edit&&legacyBannerPath(edit.image_path)&&<div className="grid gap-2">
  <img src={'/'+edit.image_path} className="max-w-full rounded-lg" alt="변경 전 띠배너"/>
  <p className="text-xs text-cm-muted-foreground">저장하면 위 통이미지를 아래 제목, 배경색, 링크 문구와 우측 하단 이미지로 교체합니다.</p>
 </div>}
 <Label htmlFor="title">제목</Label><Input id="title" name="title" required maxLength={120} defaultValue={edit?.title}/>
 <div className="grid gap-1"><Label htmlFor="strip-color">배경색 (HEX)</Label><ColorPicker id="strip-color" color={color} onChange={setColor}/><input type="hidden" name="background_color" value={color}/></div>
 <div className="grid gap-2"><Label htmlFor="link">바로가기 링크 주소</Label>
 <Input id="link" name="link_url" required defaultValue={edit?.link_url??'/'} placeholder="/guide/partner 또는 https://..." maxLength={500}/></div>
 <div className="grid gap-2"><Label htmlFor="link_label">바로가기 문구</Label>
 <Input id="link_label" name="link_label" required maxLength={40} defaultValue={edit?.link_label??'바로가기'}/></div>
 <div className="grid gap-2"><Label htmlFor="image">우측 하단 이미지 (1:1)</Label>
 {edit?.image_path&&!legacyBannerPath(edit.image_path)&&<><AdminImageThumbnail path={edit.image_path} label="기존 이미지" className="size-20"/>
 </>}
 <Input id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp"/>
 <p className="text-xs text-cm-muted-foreground">정사각형으로 자동 자릅니다. 배경이 투명한 PNG를 권장합니다.</p></div>

 <Label className="flex gap-2 items-center"><Switch checked={active} disabled={busy||(!edit?.is_active&&count>=3)} onCheckedChange={setActive}/>메인페이지 노출</Label><input type="hidden" name="is_active" value={active?'on':'off'}/>
 {error&&<p role="alert" className="text-sm text-cm-destructive">{error}</p>}<DialogFooter><Button type="submit" disabled={busy}>{busy?'저장 중':'저장'}</Button></DialogFooter>
 </form></AdminEditDialogContent></Dialog></section>;
}

import ColorPicker from '@/app/_components/admin/color-picker';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { Badge } from '@/app/_components/shadcn/badge';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem } from '@/app/_components/shadcn/dropdown-menu';
import { flexRender,getCoreRowModel,useReactTable,type ColumnDef,type VisibilityState } from '@tanstack/react-table';
import { Table,TableHeader,TableRow,TableHead,TableBody,TableCell } from '@/app/_components/shadcn/table';
const fmt=(s:string)=>new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'}).format(new Date(s));
function StripTable({rows,onEdit,onDelete,busy,submit}:{busy:boolean;submit:(f:FormData)=>Promise<void>;rows:SmallBanner[];onEdit:(r:SmallBanner)=>void;onDelete:(r:SmallBanner)=>Promise<{ok:boolean;message:string}>}){
 const [q,setQ]=useState(''),[page,setPage]=useState(1),[sort,setSort]=useState<{key:'created_at'|'updated_at';desc:boolean}>({key:'created_at',desc:true}),[columnVisibility,setColumnVisibility]=useState<VisibilityState>({});
 const status=(r:SmallBanner)=>r.is_active?'노출 중':'숨김';
 const active=rows.filter(r=>r.is_active);
 function order(r:SmallBanner){
  const i=active.indexOf(r);
  return <OrderCell label={r.title} index={i} count={active.length} disabled={busy} onMove={delta=>{
   const other=active[i+delta];if(!other)return;
   const f=new FormData();
   f.set('operation',delta<0?'up':'down');f.set('id',r.id);f.set('updated_at',r.updated_at);
   f.set('neighbor',other.id);f.set('version',other.updated_at);void submit(f);
  }}/>;
 }
 const filtered=rows.filter(r=>[r.title,r.link_url,r.background_color].join(' ').toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>Number(b.is_active)-Number(a.is_active)||(a.is_active&&b.is_active?active.indexOf(a)-active.indexOf(b):0)||(Date.parse(a[sort.key])-Date.parse(b[sort.key]))*(sort.desc?-1:1)||a.id.localeCompare(b.id));
 const last=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(page,last);
 const columns:ColumnDef<SmallBanner>[]=[{id:'index',header:'No.',enableHiding:false,cell:({row})=>`${(current-1)*10+row.index+1}.`},{id:'status',header:'상태',cell:({row})=><Badge variant={status(row.original)==='노출 중'?'default':'secondary'}>{status(row.original)}</Badge>},{id:'image',header:'이미지',cell:({row:{original:r}})=>legacyBannerPath(r.image_path)?<img src={'/'+r.image_path} className="w-28" alt={r.title}/>:<AdminImageThumbnail path={r.image_path} label="이미지" className="size-12"/>},{accessorKey:'background_color',header:'배경색',cell:({row})=><><span className="mr-2 inline-block size-4 rounded align-middle" style={{backgroundColor:row.original.background_color}}/>{row.original.background_color}</>},{accessorKey:'title',header:'제목',enableHiding:false,cell:({row})=>row.original.title},{id:'sort_order',header:'노출 순서',enableHiding:false,cell:({row})=>order(row.original)},{id:'actions',header:'관리',enableHiding:false,cell:({row})=><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>onEdit(row.original)}>수정</Button><DeleteItem label={row.original.title} onDelete={()=>onDelete(row.original)}/></div>},{accessorKey:'created_at',header:'생성 일시',cell:({row})=>fmt(row.original.created_at)},{accessorKey:'updated_at',header:'최종 편집 일시',cell:({row})=>fmt(row.original.updated_at)}];
 const table=useReactTable({data:filtered.slice((current-1)*10,current*10),columns,state:{columnVisibility},onColumnVisibilityChange:setColumnVisibility,getCoreRowModel:getCoreRowModel(),getRowId:r=>r.id,manualPagination:true});
 return <div className="w-full min-w-0"><p className="mt-4 text-sm text-cm-muted-foreground">노출 중 {rows.filter(r=>status(r)==='노출 중').length}/3</p><div className="flex flex-wrap items-center gap-2 py-4"><Input className="h-8 max-w-sm" placeholder="띠배너 검색..." value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="ml-auto h-8">속성 <ChevronDown/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{table.getAllLeafColumns().filter(c=>c.getCanHide()).map(c=><DropdownMenuCheckboxItem key={c.id} checked={c.getIsVisible()} onCheckedChange={v=>c.toggleVisibility(!!v)}>{String(c.columnDef.header)}</DropdownMenuCheckboxItem>)}</DropdownMenuContent></DropdownMenu></div><div className="overflow-hidden rounded-md border"><Table><TableHeader>{table.getHeaderGroups().map(g=><TableRow key={g.id}>{g.headers.map(h=><TableHead key={h.id}>{h.column.id==='created_at'||h.column.id==='updated_at'?<Button variant="ghost" size="sm" onClick={()=>{const key=h.column.id as 'created_at'|'updated_at';setSort(s=>({key,desc:s.key===key?!s.desc:true}));setPage(1);}}>{String(h.column.columnDef.header)} <ArrowUpDown/> {sort.key===h.column.id?(sort.desc?'↓':'↑'):''}</Button>:flexRender(h.column.columnDef.header,h.getContext())}</TableHead>)}</TableRow>)}</TableHeader><TableBody>{table.getRowModel().rows.map(r=><TableRow key={r.id} className={status(r.original)==='노출 중'?'bg-white':'bg-gray-100'}>{r.getVisibleCells().map(c=><TableCell key={c.id}>{flexRender(c.column.columnDef.cell,c.getContext())}</TableCell>)}</TableRow>)}{!filtered.length&&<TableRow><TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 text-center">띠배너가 없습니다.</TableCell></TableRow>}</TableBody></Table></div><div className="flex flex-wrap items-center gap-2 py-4"><span className="flex-1 text-sm text-cm-muted-foreground">총 {filtered.length}개</span><Button variant="outline" size="sm" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button>{[...new Set([1,current-1,current,current+1,last].filter(n=>n>=1&&n<=last))].sort((a,b)=>a-b).map(n=><Button key={n} size="sm" variant={n===current?'outline':'ghost'} onClick={()=>setPage(n)}>{n}</Button>)}<Button variant="outline" size="sm" disabled={current===last} onClick={()=>setPage(current+1)}>다음</Button></div></div>;
}
