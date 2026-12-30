'use client';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Label} from '@/app/_components/shadcn/label';
import PositionBadge,{themes} from '@/app/_components/admin/position-badge';
import DeleteItem from '@/app/_components/admin/delete-item';
import {Badge} from '@/app/_components/shadcn/badge';
import {ArrowDown,ArrowUp} from 'lucide-react';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/app/_components/shadcn/tabs';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/app/_components/shadcn/select';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/app/_components/shadcn/dialog';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import {type NewsGroup,type NewsRecord} from '@/app/_lib/admin/common/news/model';
import {saveCommunityNews,saveNewsGroup} from '@/app/_lib/admin/common/news/actions';

type Props={rows:NewsRecord[];groups:NewsGroup[]};

function GroupManager({rows,groups}:Props){
 const router=useRouter();
 const [q,search]=useState('');
 const [editing,edit]=useState<NewsGroup|null>(null);
 const [busy,setBusy]=useState(false);
 const filtered=groups.filter(g=>g.name.toLowerCase().includes(q.trim().toLowerCase()));
 async function save(form:FormData){
  setBusy(true);
  try{
   const result=await saveNewsGroup(form);
   if(!result.ok){toast.error(result.message);return;}
   edit(null);search('');toast.success(result.message);router.refresh();
  }catch{toast.error('저장하지 못했습니다.');}finally{setBusy(false);}
 }
 return <div className="space-y-4">
  <div className="flex gap-2">
   <Input aria-label="구분 검색" className="max-w-sm" placeholder="구분 검색..." value={q} onChange={e=>search(e.target.value)}/>
   <Button variant="outline" onClick={()=>search('')}>초기화</Button>
   <Button className="ml-auto" onClick={()=>edit({code:'',name:'',color:themes[0][1],updated_at:''})}>등록</Button>
  </div>
  <div className="overflow-x-auto rounded-lg border">
   <table className="w-full whitespace-nowrap text-left text-sm">
    <thead className="border-b bg-cm-muted/30"><tr>{['No.','구분','관련 소식 수','관리','최종 편집 일시'].map(h=><th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
    <tbody className="divide-y">{filtered.map((g,i)=><tr key={g.code}>
     <td className="p-3">{i+1}.</td>
     <td className="p-3"><PositionBadge name={g.name} color={g.color}/></td>
     <td className="p-3">{rows.filter(r=>r.category===g.code).length}건</td>
     <td className="p-3"><Button size="sm" variant="outline" onClick={()=>edit(g)}>수정</Button></td>
     <td className="p-3">{new Date(g.updated_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</td>
    </tr>)}
    {!filtered.length&&<tr><td className="p-10 text-center" colSpan={5}>검색 결과가 없습니다.</td></tr>}
    </tbody>
   </table>
  </div>
  <Dialog open={!!editing} onOpenChange={open=>{if(!open&&!busy)edit(null);}}>
   {editing&&<DialogContent className="gap-6">
    <div className="space-y-2"><DialogTitle>구분 {editing.code?'수정':'등록'}</DialogTitle>
    <DialogDescription>저장하면 해당 구분을 사용하는 모든 소식에 반영됩니다.</DialogDescription></div>
    <form className="grid gap-6" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget));}}>
     <input type="hidden" name="code" value={editing.code}/>
     <input type="hidden" name="updated_at" value={editing.updated_at}/>
     <div className="grid gap-2"><Label htmlFor="group-name">구분</Label>
      <Input id="group-name" name="name" required maxLength={40} defaultValue={editing.name}/></div>
     <fieldset><legend className="mb-2 text-sm font-medium">구분 색상</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{themes.map(([key,color,label])=>
       <label key={key} className="flex cursor-pointer justify-center rounded-md border p-2 has-checked:ring-2 has-focus-visible:ring-2">
        <input type="radio" name="color" className="sr-only" value={color} defaultChecked={editing.color===color} required/>
        <PositionBadge color={color} name={label}/>
       </label>)}</div>
     </fieldset>
     <Button disabled={busy} type="submit" className="justify-self-end">저장</Button>
    </form>
   </DialogContent>}
  </Dialog>
 </div>;
}

export default function NewsManager({rows,groups}:Props){
 const fmt=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
 const [section,setSection]=useState('list');
 const [asc,setAsc]=useState(false);
 const byCode=new Map(groups.map(g=>[g.code,g]));
 const router=useRouter(),[tab,setTab]=useState('all'),[q,setQ]=useState(''),[page,setPage]=useState(1);
 const filtered=rows.filter(r=>(tab==='all'||r.category===tab)&&[r.title,r.excerpt,r.outlet?.name??r.source].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  .sort((a,b)=>(asc?1:-1)*(a.published_date.localeCompare(b.published_date)||a.id-b.id));
 const total=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(page,total);
 function open(r:NewsRecord|null){router.push(r?'/admin/common/news/'+r.id+'/edit':'/admin/common/news/new?category='+tab);}
 function remove(r:NewsRecord){
  const f=new FormData();f.set('id',String(r.id));f.set('updated_at',r.updated_at);f.set('operation','delete');
  return saveCommunityNews(f);
 }
 return <section className="space-y-5"><Toaster/><h1 className="text-2xl font-semibold">청맥 소식</h1>
 <Tabs value={section} onValueChange={setSection}>
  <TabsList className="max-w-full h-auto! flex-wrap"><TabsTrigger value="list">소식 목록</TabsTrigger><TabsTrigger value="groups">구분</TabsTrigger></TabsList>
 <TabsContent value="groups" className="mt-3 min-w-0"><GroupManager rows={rows} groups={groups}/></TabsContent>
 <TabsContent value="list" className="mt-3 min-w-0 space-y-5">
 <div className="flex flex-wrap gap-2">
  <Select value={tab} onValueChange={v=>{setTab(v);setPage(1);}}>
   <SelectTrigger aria-label="구분 필터" className="min-w-36"><SelectValue/></SelectTrigger>
   <SelectContent><SelectItem value="all">전체 보기</SelectItem>
    {groups.map(g=><SelectItem key={g.code} value={g.code}><PositionBadge color={g.color} name={g.name}/></SelectItem>)}
   </SelectContent>
  </Select>
  <Input aria-label="제목, 요약, 언론사 검색" value={q} className="max-w-sm" placeholder="제목, 요약, 언론사 검색" onChange={e=>{setQ(e.target.value);setPage(1);}}/><Button variant="outline" onClick={()=>{setQ('');setPage(1);setTab('all');setAsc(false);}}>초기화</Button><Button className="ml-auto" onClick={()=>open(null)}>등록</Button></div>
 <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm whitespace-nowrap"><thead className="border-b bg-cm-muted/30"><tr>{['No.','상태','상단 고정','구분','이미지','제목','게시일','생성 일시','최종 편집 일시','관리'].map(x=>x==='게시일'?<th key={x} aria-sort={asc?'ascending':'descending'} className="p-3 text-left font-medium">
 <button type="button" className="flex items-center gap-1 cursor-pointer" onClick={()=>{setAsc(!asc);setPage(1);}}>게시일{asc?<ArrowUp size={15}/>:<ArrowDown size={15}/>}</button>
 </th>:<th key={x} className="p-3 text-left font-medium">{x}</th>)}</tr></thead><tbody className="divide-y">{filtered.slice((current-1)*10,current*10).map((r,i)=><tr key={r.id} className={r.is_published?'':'bg-gray-100'}>
 <td className="p-3">{(current-1)*10+i+1}.</td>
 <td className="p-3"><Badge variant={r.is_published?'default':'secondary'}>{r.is_published?'게시 중':'임시 저장'}</Badge></td>
 <td className="p-3"><Badge variant={r.is_pinned?'blue':'secondary'}>{r.is_pinned?'고정':'미고정'}</Badge></td>
 <td className="p-3"><PositionBadge color={byCode.get(r.category)?.color} name={byCode.get(r.category)?.name??r.category}/></td><td className="p-3">{r.demo_key&&!r.image_path?<span className="text-xs">예시</span>:<AdminImageThumbnail path={r.image_path} label="대표 이미지" className="size-12"/>}</td><td className="p-3 whitespace-normal min-w-48">{r.title}</td><td className="p-3">{r.published_date}</td><td className="p-3">{fmt.format(new Date(r.created_at))}</td>
 <td className="p-3">{fmt.format(new Date(r.updated_at))}</td>
 <td className="p-3"><Button variant="outline" size="sm" onClick={()=>open(r)}>수정</Button>
 <DeleteItem label={r.title} onDelete={()=>remove(r)}/></td></tr>)}{!filtered.length&&<tr><td colSpan={10} className="p-10 text-center text-cm-muted-foreground">{rows.length?'검색 결과가 없습니다.':'등록된 소식이 없습니다.'}</td></tr>}</tbody></table></div>
 <div className="flex items-center justify-between text-sm"><span>총 {filtered.length}건</span><div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button>{current} / {total}<Button variant="outline" size="sm" disabled={current===total} onClick={()=>setPage(current+1)}>다음</Button></div></div>
 </TabsContent></Tabs></section>;}
