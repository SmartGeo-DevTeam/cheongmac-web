'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/app/_components/shadcn/dialog';
import DeleteItem from './delete-item';
import {saveCatalog} from '@/app/_lib/admin/common/catalog/actions';
import {feeGroups,equipmentGroups,feeFields,type Entry,type Kind} from '@/app/_lib/admin/common/catalog/model';
import type {NonCoveredFee} from '@/app/_types/non-covered-fees/fee';

function FeeFields({item}:{item?:NonCoveredFee}){
 return <>{(Object.keys(feeFields) as (keyof NonCoveredFee)[]).map(k=><label key={k} className="grid gap-1">{feeFields[k]}
 {k.endsWith('Included')?<select className="h-9 rounded-md border px-2" name={k} defaultValue={item?.[k]}><option value="">해당 없음</option><option>O</option><option>X</option></select>:
 <Input name={k} required={['name','price','updatedAt'].includes(k)} type={k==='updatedAt'?'date':'text'} defaultValue={k==='updatedAt'?item?.updatedAt.replaceAll('.','-'):item?.[k]}/>}</label>)}</>
}
const time=(s:string)=>new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
export default function CatalogTable({kind,rows}:{kind:Kind;rows:Entry[]}){
 const eq=kind==='equipment',title=eq?'첨단 의료 장비':'비급여진료비',groups=eq?equipmentGroups:feeGroups;
 const [q,search]=useState(''),[group,filter]=useState(''),[edit,open]=useState<Entry|null|undefined>(),[busy,setBusy]=useState(false);
 const router=useRouter();
 const list=rows.filter(r=>(!group||group===r.section)&&Object.values(r.payload).join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 async function save(form:FormData){
  setBusy(true);
  try{
   const res=await saveCatalog(form);
   if(!res.ok)return toast.error(res.message);
   open(undefined);toast.success(res.message);router.refresh();
  }catch{toast.error('저장 결과를 확인해 주세요.')}finally{setBusy(false)}
 }
 return <section className="min-w-0 space-y-5"><Toaster/><h1 className="text-2xl font-semibold">{title}</h1>
 {!eq&&<p className="text-sm text-amber-800">비용 단위는 천원입니다. 시안에서 옮긴 초기 자료는 원무팀 원본과 대조해 주세요.</p>}
 <div className="flex flex-wrap gap-2"><select aria-label="분류 필터" className="rounded-md border px-3" value={group} onChange={e=>filter(e.target.value)}><option value="">전체 분류</option>{groups.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>
 <Input className="max-w-sm" placeholder={eq?'장비명, 모델명 검색':'명칭, 코드 검색'} value={q} onChange={e=>search(e.target.value)}/>
 <Button variant="outline" onClick={()=>{filter('');search('')}}>초기화</Button><Button className="ml-auto" onClick={()=>eq?router.push('/admin/common/equipment/new'):open(null)}>등록</Button></div>
 <div className="overflow-x-auto rounded-lg border"><table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-3 [&_th]:p-3">
 <thead className="bg-cm-muted/40"><tr>{['No.','분류',...(eq?['이미지','장비명','모델명']:['코드','명칭','비용 (천원)','최종변경일']),'순서','관리','생성 일시','최종 편집 일시'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody className="divide-y">{list.map(({payload:p,...r},i)=>{
 const name='title' in p?p.title:p.name;
 return <tr key={r.id}><td>{i+1}.</td><td>{groups.find(([v])=>v===r.section)?.[1]}</td>
 {'title' in p?<><td><img className="size-14 rounded border object-contain" src={p.image} alt=""/></td><td>{name}</td><td>{p.model}</td></>:<><td>{p.code}</td><td>{name}</td><td>{p.price}</td><td>{p.updatedAt}</td></>}
 <td>{r.sort_order}</td><td><Button variant="outline" size="sm" onClick={()=>eq?router.push('/admin/common/equipment/'+r.id+'/edit'):open({...r,payload:p})}>수정</Button>
 <DeleteItem label={name} onDelete={()=>{const f=new FormData();f.set('kind',kind);f.set('operation','delete');f.set('id',r.id);f.set('updated_at',r.updated_at);return saveCatalog(f)}}/></td>
 <td>{time(r.created_at)}</td><td>{time(r.updated_at)}</td></tr>})}</tbody></table>
 {!list.length&&<p className="p-8 text-center">검색 결과가 없습니다.</p>}</div><p>총 {list.length}건</p>
 <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)open(undefined)}}>
 {edit!==undefined&&<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl"><DialogTitle>{title} {edit?'수정':'등록'}</DialogTitle>
 <DialogDescription>{eq?'빈 상세 항목은 표시하지 않습니다.':'금액 범위와 소수점은 입력한 표기를 유지합니다.'}</DialogDescription>
 <form className="grid gap-5 text-sm sm:grid-cols-2 [&_label]:grid [&_label]:gap-1" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget))}}>
 <input type="hidden" name="kind" value={kind}/><input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/>
 <label>분류<select className="h-9 rounded-md border px-2" name="section" defaultValue={edit?.section||group||groups[0][0]}>{groups.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
 <label>노출 순서<Input type="number" min={0} max={100000} name="sort_order" required defaultValue={edit?.sort_order??rows.length+1}/></label>
 {<FeeFields item={edit?.payload as NonCoveredFee}/>}
 <Button className="col-span-full justify-self-end" disabled={busy} type="submit">저장</Button></form></DialogContent>}</Dialog></section>
}
