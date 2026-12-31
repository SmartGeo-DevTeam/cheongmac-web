'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/app/_components/shadcn/tabs';
import {Dialog,DialogTitle,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/app/_components/shadcn/select';
import EditDialog from '@/app/_components/admin/edit-dialog-content';
import DatePicker from '@/app/_components/admin/date-picker';
import BadgePalette from '@/app/_components/admin/badge-palette';
import PositionBadge from '@/app/_components/admin/position-badge';
import DeleteItem from '@/app/_components/admin/delete-item';
import {OrderCell} from '@/app/_components/admin/order-buttons';
import {feeFields} from '@/app/_lib/admin/common/catalog/model';
import {saveCatalog} from '@/app/_lib/admin/common/catalog/actions';
import {updateFeeOrder} from '@/app/_lib/admin/common/catalog/fee-actions';
import type {feeCatalog} from '@/app/_lib/admin/common/catalog/queries.server';

type Section=Awaited<ReturnType<typeof feeCatalog>>[number];
type Row=Section['rows'][number];
const time=(s:string)=>new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
const table='w-full whitespace-nowrap text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_th]:font-medium [&_thead]:bg-cm-muted/40 [&_tr]:border-b [&_tbody_tr:last-child]:border-0';
function formFor(row:Row){
 const form=new FormData();
 form.set('kind','non-covered-fees');
 form.set('id',row.id);
 form.set('updated_at',row.updated_at);
 form.set('operation','delete');
 return form;
}
export default function FeeManager({sections}:{sections:Section[]}){
 const router=useRouter();
 const [busy,start]=useTransition();
 const [query,search]=useState(''),[group,filter]=useState('all'),[page,setPage]=useState(1);
 const [edit,open]=useState<Row|null|undefined>(),[badge,choose]=useState<Section>();
 const groups=sections.filter(s=>s.id!=='room');
 const term=query.trim().toLowerCase();
 const list=sections.filter(s=>group==='all'||group===s.id).flatMap(s=>s.rows.map((row,i)=>({row,i,s})))
  .filter(({row,s})=>[s.name,...Object.values(row.payload)].join(' ').toLowerCase().includes(term));
 const [sort,setSort]=useState<{key:string;dir:1|-1}>();
 if(sort){
  const date=(r:Row)=>sort.key==='최종 변경일'?Date.parse(r.payload.updatedAt.trim().replace(/[./]/g,'-').replace(/-$/,'')):Date.parse(r.updated_at);
  list.sort(({row:a},{row:b})=>{
   const x=date(a),y=date(b);
   return isNaN(x)?Number(!isNaN(y)):isNaN(y)?-1:(x-y)*sort.dir;
  });
 }
 const pages=Math.max(1,Math.ceil(list.length/10)),current=Math.min(page,pages),offset=(current-1)*10;
 function run(task:()=>Promise<{ok:boolean;message:string}>){
  start(async()=>{
   try{
    const result=await task();
    if(!result.ok){toast.error(result.message);return}
    open(undefined);choose(undefined);toast.success(result.message);router.refresh();
   }catch{toast.error('새로고침 후 저장 결과를 확인하세요.')}
  });
 }
 function order(scope:string,items:{id:string;updated_at:string}[],index:number,label:string){
  const item=items[index];
  return <OrderCell label={label} index={index} count={items.length} disabled={busy||(scope!=='sections'&&!!sort)}
   onMove={d=>{
    const next=items[index+d];
    if(next)run(()=>updateFeeOrder(scope,item.id,item.updated_at,d,next.id,next.updated_at));
   }}/>;
 }
 return <section className="min-w-0 space-y-5"><Toaster/>
  <h1 className="text-2xl font-semibold">비급여진료비</h1>
  <Tabs defaultValue="fees">
   <TabsList><TabsTrigger value="fees">비급여진료비 목록</TabsTrigger><TabsTrigger value="groups">구분</TabsTrigger></TabsList>
   <TabsContent value="fees" className="min-w-0 space-y-4">
    <div className="flex flex-wrap gap-2">
     <Select value={group} onValueChange={v=>{filter(v);setPage(1)}}>
      <SelectTrigger aria-label="구분 필터" className="w-44"><SelectValue/></SelectTrigger>
      <SelectContent><SelectItem value="all">전체 구분</SelectItem>{sections.map(s=><SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
     </Select>
     <Input className="max-w-sm" placeholder="명칭, 코드, 분류 검색" value={query} onChange={e=>{search(e.target.value);setPage(1)}}/>
     <Button variant="outline" onClick={()=>{search('');filter('all');setSort(undefined);setPage(1)}}>초기화</Button>
     <Button className="ml-auto" disabled={busy} onClick={()=>open(null)}>등록</Button>
    </div>
    {term&&<p className="text-sm text-cm-muted-foreground">화살표는 검색 결과와 관계없이 같은 구분의 전체 순서에서 한 칸 이동합니다.</p>}
    <div className="overflow-x-auto rounded-lg border"><table className={table}>
     <thead><tr>{['No.','구분','중분류','소분류','코드','명칭','비용 (천원)','최종 변경일','노출 순서','관리','생성 일시','최종 편집 일시'].map(x=>['최종 변경일','최종 편집 일시'].includes(x)?
      <th key={x} aria-sort={sort?.key===x?sort.dir===1?'ascending':'descending':'none'}>
       <button type="button" className="cursor-pointer" onClick={()=>{setSort({key:x,dir:sort?.key===x&&sort.dir===-1?1:-1});setPage(1)}}>{x} {sort?.key===x?sort.dir===1?'↑':'↓':'↕'}</button></th>:<th key={x}>{x}</th>)}</tr></thead>
     <tbody>{list.slice(offset,offset+10).map(({row,s,i},n)=>{
      const p=row.payload;
      return <tr key={row.id}><td>{offset+n+1}.</td>
       <td>{s.id==='room'?s.name:<PositionBadge name={s.name} color={s.color}/>}</td>
       <td>{p.category}</td><td>{p.subcategory}</td><td>{p.code}</td>
       <td className="min-w-48 max-w-72 whitespace-normal wrap-break-word">{p.name}</td><td>{p.price}</td><td>{p.updatedAt}</td><td>{order(s.id,s.rows,i,p.name)}</td>
       <td><div className="flex gap-2 [&_button]:ml-0!"><Button size="sm" variant="outline" disabled={busy} onClick={()=>open(row)}>수정</Button>
        <DeleteItem label={p.name} onDelete={()=>saveCatalog(formFor(row))}/></div></td>
       <td>{time(row.created_at)}</td><td>{time(row.updated_at)}</td></tr>;
     })}</tbody></table>
     {!list.length&&<p className="p-8 text-center">검색 결과가 없습니다.</p>}
    </div>
    <div className="flex items-center gap-3 text-sm">총 {list.length}건
     <Button className="ml-auto" size="sm" variant="outline" disabled={current===1} onClick={()=>setPage(current-1)}>이전</Button>
     {current} / {pages}<Button size="sm" variant="outline" disabled={current===pages} onClick={()=>setPage(current+1)}>다음</Button>
    </div>
   </TabsContent>
   <TabsContent value="groups" className="min-w-0 space-y-4">
    <p className="text-sm text-cm-muted-foreground">상급병실료차액은 표 맨 위에 표시됩니다. 배지 색상은 관리자 목록에만 적용됩니다.</p>
    <div className="overflow-x-auto rounded-lg border"><table className={table}>
     <thead><tr>{['No.','구분','항목 수','노출 순서','관리'].map(x=><th key={x}>{x}</th>)}</tr></thead>
     <tbody>{groups.map((s,i)=><tr key={s.id}><td>{i+1}.</td><td><PositionBadge name={s.name} color={s.color}/></td>
      <td>{s.rows.length}건</td><td>{order('sections',groups,i,s.name)}</td>
      <td><Button size="sm" variant="outline" disabled={busy} onClick={()=>choose(s)}>수정</Button></td></tr>)}</tbody>
    </table></div>
   </TabsContent>
  </Tabs>
  <Dialog open={!!badge||edit!==undefined} onOpenChange={v=>{if(!v&&!busy){choose(undefined);open(undefined)}}}>
   <EditDialog calendar>
    <div className="space-y-2"><DialogTitle>{badge?badge.name+' 수정':'비급여진료비 '+(edit?'수정':'등록')}</DialogTitle>
     <DialogDescription>{badge?'목록에 표시할 색상을 선택하세요.':'비용은 천원 단위로 입력하세요. 새 항목은 해당 구분의 마지막에 추가됩니다.'}</DialogDescription></div>
    <form className="grid gap-5" onSubmit={e=>{
     e.preventDefault();const f=new FormData(e.currentTarget);
     if(badge)run(()=>updateFeeOrder('sections',badge.id,badge.updated_at,0,undefined,undefined,String(f.get('color'))));
     else run(()=>saveCatalog(f));
    }}>
     {badge?<BadgePalette initial={badge.color}/>:<>
      <input type="hidden" name="kind" value="non-covered-fees"/>
      <input type="hidden" name="id" value={edit?.id??''}/>
      <input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
      <input type="hidden" name="sort_order" value={edit?.sort_order??0}/>
      <div className="grid gap-2 text-sm"><label htmlFor="section">구분</label>
       <Select name="section" defaultValue={edit?.section??(group==='all'?'procedure':group)}>
        <SelectTrigger id="section" className="w-full"><SelectValue/></SelectTrigger>
        <SelectContent>{sections.map(s=><SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
       </Select>
      </div>
      <div className="grid gap-4 text-sm sm:grid-cols-2">
       {(Object.keys(feeFields) as (keyof typeof feeFields)[]).map(k=><div key={k} className={'grid gap-2 '+(['name','note'].includes(k)?'sm:col-span-2':'')}>
        <label htmlFor={k}>{feeFields[k]}</label>
        {k==='updatedAt'?<DatePicker name={k} initial={edit?.payload.updatedAt.replaceAll('.','-')}/>:
         k.endsWith('Included')?<select className="h-9 rounded-md border px-2" id={k} name={k} defaultValue={edit?.payload[k]??''}><option value="">해당 없음</option><option>O</option><option>X</option></select>:
         <Input id={k} name={k} required={k==='name'||k==='price'} placeholder={k==='price'?'예) 0.245, 50~70':undefined} defaultValue={edit?.payload[k]??''}/>}
       </div>)}
      </div>
     </>}
     <DialogFooter><Button type="submit" disabled={busy}>저장</Button></DialogFooter>
    </form>
   </EditDialog>
  </Dialog>
 </section>;
}
