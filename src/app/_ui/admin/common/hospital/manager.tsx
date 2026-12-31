'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Textarea} from '@/app/_components/shadcn/textarea';
import {Dialog,DialogTitle,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import EditDialog from '@/app/_components/admin/edit-dialog-content';
import DeleteItem from '@/app/_components/admin/delete-item';
import PositionBadge from '@/app/_components/admin/position-badge';
import {OrderCell} from '@/app/_components/admin/order-buttons';
import {writeDirectory} from '@/app/_lib/hospital/actions';
import {fields,type Key,type Info,type Entry,type Tour,type Facility,type Floor} from '@/app/_lib/hospital/model';
import BadgePalette from '@/app/_components/admin/badge-palette';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/app/_components/shadcn/tabs';

const time=(s:string)=>new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
const select='h-9 rounded-md border bg-cm-background px-3 text-sm';
function useSave(){
 const [busy,start]=useTransition();
 const router=useRouter();
 return {busy,save:(form:FormData,close?:()=>void)=>start(async()=>{
  try{
   const result=await writeDirectory(form);
   if(!result.ok){toast.error(result.message);return}
   close?.();toast.success(result.message);router.refresh();
  }catch{toast.error('새로고침 후 저장 결과를 확인하세요.')}
 })};
}
const panels:[string,Key[]][]=[
 ['기본 정보',['name','english','director','registration','phone','fax','address','extra']],
 ['진료시간',['weekday','lunch','saturday','closed']],

 ['오시는 길',['lat','lng','navermap','kakaomap','tmap','googlemap']],
 ['소셜 미디어',['youtube','instagram','naver-blog','naver-talktalk']],
];
export function InfoForm({entry}:{entry:Entry<Info>}){
 const {busy,save}=useSave();
 return <section className="space-y-5"><Toaster/>
  <h1 className="text-2xl font-semibold">병원 정보</h1>
  <form key={entry.updated_at} onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget))}} className="space-y-5">
   <input type="hidden" name="board" value="hospital-info"/><input type="hidden" name="id" value={entry.id}/><input type="hidden" name="version" value={entry.updated_at}/>
   <div className="grid grid-cols-1 items-start gap-5">
    {panels.map(([title,keys])=><section className="grid min-w-0 gap-4 rounded-xl border bg-cm-card p-5" key={title}>
     <h2 className="text-lg font-semibold">{title}</h2>
     {title==='오시는 길'&&<p className="text-sm text-cm-muted-foreground">위도·경도는 지도 핀에 적용됩니다. 이전 시 길찾기 링크 4개도 함께 변경하세요.</p>}
     {title==='소셜 미디어'&&<p className="text-sm text-cm-muted-foreground">HTTPS 주소를 입력하세요. 미등록 링크는 / 로 두세요.</p>}
     {keys.map(k=><label key={k} className="grid min-w-0 gap-2 text-sm">{fields[k]}
      {['departments','specialty','scale'].includes(k)?<Textarea name={k} required defaultValue={entry.payload[k]}/>:
       <Input name={k} required={k!=='extra'} defaultValue={entry.payload[k]}/>}
     </label>)}
    </section>)}
   </div>
   <div className="sticky bottom-0 flex items-center justify-end gap-4 border-t bg-cm-background py-4 text-sm">
    최종 편집 일시 {time(entry.updated_at)}<Button disabled={busy}>{busy?'저장 중':'저장'}</Button>
   </div>
  </form>
 </section>;
}
const accept='image/png,image/jpeg,image/webp';
function FacilityFields({item,floors,types}:{types:Tour["types"];item?:Entry<Facility>;floors:Tour['floors']}){
 const p=item?.payload,d=p?.detail;
 const [lines,setLines]=useState(()=>d?.info?.map((_,i)=>String(i))??[]);
 return <>
  <label>대표 이미지{p&&<img src={p.thumbnail} alt={p.name} className="h-20 rounded"/>}
   <Input type="file" accept={accept} name="thumbnail" required={!p}/></label>
  <label>구분<select name="category" className={select} defaultValue={p?.category}>{types.map(c=><option key={c.id} value={c.id}>{c.payload.name}</option>)}</select></label>
  <label>층<select name="parent_id" required className={select} defaultValue={item?.parent_id??''}><option value="">층 선택</option>
   {floors.map(f=><option key={f.id} value={f.id}>{f.payload.floor} · {f.payload.title}</option>)}</select></label>
  <label>시설명<Input name="name" required defaultValue={p?.name}/></label>
  <label>검색 키워드 (쉼표로 구분)<Input name="keywords" defaultValue={p?.searchKeywords?.join(', ')}/></label>
  <label>상세 제목<Input name="title" placeholder="비워두면 시설명 사용" defaultValue={d?.title}/></label>
  <label>상세 설명<Textarea name="description" defaultValue={d?.description}/></label>
  {lines.map(slot=><div key={slot} className="grid gap-3 rounded-lg border p-3">
   <label>안내 항목<Input name="label" required placeholder="운영시간, 비고 등" defaultValue={d?.info?.[Number(slot)]?.label}/></label>
   <label>안내 내용 (한 줄씩)<Textarea name="values" required defaultValue={d?.info?.[Number(slot)]?.values.join('\n')}/></label>
   <Button type="button" variant="outline" size="sm" onClick={()=>setLines(lines.filter(x=>x!==slot))}>항목 삭제</Button>
  </div>)}
  <Button type="button" variant="outline" onClick={()=>setLines([...lines,crypto.randomUUID()])}>안내 항목 추가</Button>
 </>;
}

type Row=Entry<Floor|Facility>;
export function TourManager({board,data}:{board:'floors'|'facilities';data:Tour}){
 const types=data.types;const isFloor=board==='floors',title=isFloor?'층별 안내':'시설 안내',rows:Row[]=data[board];
 const {save,busy}=useSave();
 const [edit,open]=useState<Row|null|undefined>(),[query,search]=useState(''),[group,filter]=useState(''),[page,go]=useState(1);
 const parent=(r:Row)=>data.floors.find(f=>f.id===r.parent_id)?.payload;
 const list=rows.map((row,index)=>({row,index})).filter(({row:r})=>{
  const p=r.payload;
  const text='floor' in p?[p.floor,p.label,p.title,...p.descriptions]:[p.name,p.detail?.title,parent(r)?.floor,parent(r)?.label,...(p.searchKeywords??[])];
  return (!group||('category' in p&&p.category===group))&&text.join(' ').toLowerCase().includes(query.trim().toLowerCase());
 });
 const total=Math.max(1,Math.ceil(list.length/10)),current=Math.min(page,total),start=(current-1)*10;
 const floor=edit?.payload as Floor|undefined;
 function change(r:Row,op:string,next?:Row){
  const f=new FormData();
  for(const [k,v] of Object.entries({board,op,id:r.id,version:r.updated_at,neighbor:next?.id,stamp:next?.updated_at}))if(v)f.set(k,v);
  return f;
 }
 return <section className="min-w-0 space-y-5">
  <div className="flex flex-wrap gap-2">
   {!isFloor&&<select aria-label="시설 구분" className={select} value={group} onChange={e=>{filter(e.target.value);go(1)}}><option value="">전체 구분</option>
    {types.map(c=><option key={c.id} value={c.id}>{c.payload.name}</option>)}</select>}
   <Input className="max-w-sm" placeholder={title+' 검색'} value={query} onChange={e=>{search(e.target.value);go(1)}}/>
   <Button variant="outline" onClick={()=>{search('');filter('');go(1)}}>초기화</Button>
   <Button className="ml-auto" onClick={()=>open(null)}>등록</Button>
  </div>
  {(query||group)&&<p className="text-sm text-cm-muted-foreground">노출 순서는 전체 목록에서 변경할 수 있습니다.</p>}
  <div className="overflow-x-auto rounded-lg border">
   <table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_th]:font-medium">
    <thead className="bg-cm-muted/40"><tr>{['No.',...(isFloor?['층수','층수 표기','제목','안내']:['구분','대표 이미지','층','시설명']),'노출 순서','관리','생성 일시','최종 편집 일시'].map(x=><th key={x}>{x}</th>)}</tr></thead>
    <tbody className="divide-y">{list.slice(start,start+10).map(({row:r,index},i)=>{
     const p=r.payload,label='floor' in p?p.title:p.name;
     return <tr key={r.id}><td>{start+i+1}.</td>
      {'floor' in p?<><td><PositionBadge name={p.floor}/></td><td>{p.label}</td><td>{p.title}</td><td className="whitespace-pre-line">{p.descriptions.join('\n')}</td></>:<>
       <td><PositionBadge {...types.find(c=>c.id===p.category)!.payload}/></td>
       <td><img alt={p.name} className="h-12 w-16 rounded object-cover" src={p.thumbnail}/></td><td>{parent(r)?.label}</td><td>{p.name}</td></>}
      <td><OrderCell index={index} count={rows.length} label={label} disabled={busy||!!group||!!query} onMove={d=>save(change(r,d===1?'down':'up',rows[index+d]))}/></td>
      <td><Button size="sm" variant="outline" disabled={busy} onClick={()=>open(r)}>수정</Button>
       <DeleteItem label={label} blocked={isFloor&&data.facilities.some(x=>x.parent_id===r.id)?'연결된 시설을 먼저 이동하세요.':undefined} onDelete={()=>writeDirectory(change(r,'delete'))}/></td>
      <td>{time(r.created_at)}</td><td>{time(r.updated_at)}</td></tr>;
    })}</tbody>
   </table>{!list.length&&<p className="p-8 text-center">검색 결과가 없습니다.</p>}
  </div>
  <div className="flex items-center gap-3 text-sm">총 {list.length}건<Button className="ml-auto" variant="outline" size="sm" disabled={current<=1} onClick={()=>go(current-1)}>이전</Button>
   {current} / {total}<Button variant="outline" size="sm" disabled={current>=total} onClick={()=>go(current+1)}>다음</Button></div>
  <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)open(undefined)}}>
   <EditDialog><div className="grid gap-2"><DialogTitle>{title} {edit?'수정':'등록'}</DialogTitle><DialogDescription>저장하면 병원 둘러보기에 반영됩니다.</DialogDescription></div>
    <form className="grid gap-5 text-sm [&_label]:grid [&_label]:gap-2" onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget),()=>open(undefined))}}>
     <input type="hidden" name="board" value={board}/><input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="version" value={edit?.updated_at??''}/>
     {isFloor?<><label>층수<Input name="floor" placeholder="6F" required maxLength={8} defaultValue={floor?.floor}/></label>
      <label>층수 표기<Input name="label" placeholder="6층" required defaultValue={floor?.label}/></label>
      <label>제목<Input name="title" required defaultValue={floor?.title}/></label>
      <label>안내 (한 줄씩)<Textarea name="descriptions" required defaultValue={floor?.descriptions.join('\n')}/></label></>:
      <FacilityFields types={types} item={edit as Entry<Facility>|undefined} floors={data.floors}/>}
     <DialogFooter><Button disabled={busy}>저장</Button></DialogFooter>
    </form>
   </EditDialog>
  </Dialog>
 </section>;
}

type Kind=Tour['types'][number];
export function Directory({data,tab}:{data:Tour;tab?:string}){
 const [edit,open]=useState<Kind|null|undefined>();
 const {save,busy}=useSave();
 function change(r:Kind,op:string,next?:Kind){
  const form=new FormData();
  for(const [k,v] of Object.entries({board:'facility-types',op,id:r.id,version:r.updated_at,neighbor:next?.id,stamp:next?.updated_at}))if(v)form.set(k,v);
  return form;
 }
 return <section className="min-w-0 space-y-5"><Toaster/><h1 className="text-2xl font-semibold">층별 및 시설 안내</h1>
  <Tabs defaultValue={tab==='floors'?'floors':'facilities'} className="gap-5">
   <TabsList><TabsTrigger value="facilities">시설 목록</TabsTrigger><TabsTrigger value="floors">층 관리</TabsTrigger><TabsTrigger value="types">시설 구분</TabsTrigger></TabsList>
   {(['facilities','floors'] as const).map(b=><TabsContent className="min-w-0" key={b} value={b}><TourManager board={b} data={data}/></TabsContent>)}
   <TabsContent value="types" className="space-y-4">
    <div className="flex justify-end"><Button onClick={()=>open(null)}>등록</Button></div>
    <div className="overflow-x-auto rounded-lg border"><table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_th]:font-medium">
     <thead><tr>{['No.','시설 구분','연결 시설','노출 순서','관리','생성 일시','최종 편집 일시'].map(x=><th key={x}>{x}</th>)}</tr></thead>
     <tbody className="divide-y">{data.types.map((r,i)=>{
      const count=data.facilities.filter(f=>f.payload.category===r.id).length;
      return <tr key={r.id}><td>{i+1}.</td><td><PositionBadge {...r.payload}/></td><td>{count}건</td>
       <td><OrderCell index={i} count={data.types.length} label={r.payload.name} disabled={busy} onMove={d=>save(change(r,d===1?'down':'up',data.types[i+d]))}/></td>
       <td><Button size="sm" variant="outline" onClick={()=>open(r)}>수정</Button><DeleteItem label={r.payload.name} blocked={count?'연결된 시설의 구분을 먼저 변경하세요.':undefined} onDelete={()=>writeDirectory(change(r,'delete'))}/></td>
       <td>{time(r.created_at)}</td><td>{time(r.updated_at)}</td></tr>
     })}</tbody></table></div>
   </TabsContent>
  </Tabs>
  <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)open(undefined)}}>
   <EditDialog><DialogTitle>시설 구분 {edit?'수정':'등록'}</DialogTitle><DialogDescription>시설 안내의 구분 탭에 반영됩니다.</DialogDescription>
    <form className="grid gap-5" onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget),()=>open(undefined))}}>
     <input type="hidden" name="board" value="facility-types"/><input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="version" value={edit?.updated_at??''}/>
     <label>구분명<Input required name="name" maxLength={50} defaultValue={edit?.payload.name}/></label>
     <BadgePalette initial={edit?.payload.color}/><DialogFooter><Button disabled={busy}>저장</Button></DialogFooter>
    </form>
   </EditDialog>
  </Dialog>
 </section>
}
