'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Textarea} from '@/app/_components/shadcn/textarea';
import Editor from '@/app/_components/admin/content-editor';
import {saveCatalog} from '@/app/_lib/admin/common/catalog/actions';
import {equipmentGroups,type Entry} from '@/app/_lib/admin/common/catalog/model';
import type {EquipmentType,EquipmentCaseType} from '@/app/_data/about/equipment/equipment';

function photo(name:string,label:string,src?:string){
 return <label className="grid gap-2">{label}
 {src&&<img src={src} alt={label} className="h-24 max-w-full rounded border object-contain"/>}
 <Input name={name} type="file" accept="image/png,image/jpeg,image/webp" required={!src&&name==='cover'}/></label>
}
function CasePhotos({c}:{c:EquipmentCaseType}){
 const images=c.images?.length?c.images:c.image?[{id:'0',src:c.image,label:c.title,alt:''}]:[];
 const [slots,set]=useState(()=>Array.from({length:Math.max(1,images.length)},(_,i)=>i));
 return <><div className="grid gap-3 sm:grid-cols-2">{slots.map((j,index)=><div key={j} className="grid min-w-0 content-end gap-2">
 <input type="hidden" name={c.id+'-index'} value={j}/>
 {photo(c.id+'-image-'+j,'사례 이미지 '+(index+1),images[j]?.src)}
 <Input aria-label="이미지 문구" name={c.id+'-label-'+j} placeholder="이미지 문구" defaultValue={images[j]?.label}/>
 <Input aria-label="대체 텍스트" name={c.id+'-alt-'+j} placeholder="대체 텍스트" defaultValue={images[j]?.alt}/>
 <Button type="button" variant="outline" onClick={()=>set(slots.filter(v=>v!==j))}>이미지 제거</Button>
 </div>)}</div><Button type="button" variant="outline" onClick={()=>set([...slots,Math.max(images.length-1,...slots)+1])}>이미지 추가</Button></>
}
export default function EquipmentForm({row,order}:{row?:Entry;order:number}){
 const item=row?.payload as EquipmentType|undefined;
 const router=useRouter();
 const [busy,start]=useState(false);
 const [ready,setReady]=useState(false);
 const [rich,toggle]=useState(!!item?.detail?.body);
 const list='/admin/common/equipment';
 async function submit(form:FormData){
 start(true);
 try{
 if(!rich)form.delete('body');
 const result=await saveCatalog(form);
 if(!result.ok){toast.error(result.message);return}
 router.push(list);router.refresh();
 }catch{toast.error('저장 결과를 확인해 주세요.')}finally{start(false)}
 }
 const d=item?.detail;
 const [cases,setCases]=useState<EquipmentCaseType[]>(d?.cases??[]);
 return <form className="grid min-w-0 gap-5 text-sm lg:grid-cols-2 [&_label]:grid [&_label]:gap-2" onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget))}}>
 <Toaster/><h1 className="col-span-full text-2xl font-semibold">첨단 의료 장비 {row?'수정':'등록'}</h1>
 <input type="hidden" name="kind" value="equipment"/><input type="hidden" name="id" value={row?.id??''}/><input type="hidden" name="updated_at" value={row?.updated_at??''}/>
 <section className="grid min-w-0 content-start gap-5 rounded-xl border bg-cm-card p-5"><h2 className="text-lg font-semibold">기본 정보</h2>
 <label>분류<select className="h-9 rounded-md border px-2" name="section" defaultValue={row?.section}>{equipmentGroups.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
 <label>노출 순서<Input type="number" min={0} max={100000} name="sort_order" required defaultValue={order}/></label>
 <label>장비명<Input required name="title" defaultValue={item?.title}/></label>
 <label>모델명<Input required name="model" defaultValue={item?.model}/></label>
 <label>상세 URL 식별자<Input required name="slug" placeholder="예) ct" pattern="[a-z0-9][a-z0-9\-]*" defaultValue={item?.id}/></label>
 <label>영문명<Input name="englishName" defaultValue={d?.englishName}/></label>
 <div className="col-span-full">{photo('cover','대표 이미지',item?.image)}</div>
 <label>대표 이미지 대체 텍스트<Input name="imageAlt" defaultValue={item?.imageAlt}/></label></section>
 <section className="grid min-w-0 content-start gap-5 rounded-xl border bg-cm-card p-5"><h2 className="text-lg font-semibold">상세 정보</h2>
 <label className="col-span-full">장비 소개<Textarea name="description" defaultValue={d?.description}/></label>
 <label>주요 특징 (한 줄씩)<Textarea name="highlights" defaultValue={d?.highlights?.join('\n')}/></label>
 <label>질환 및 목적 (한 줄씩)<Textarea name="diseases" defaultValue={d?.diseases?.join('\n')}/></label>
 </section>
 <section className="col-span-full grid min-w-0 gap-4 rounded-xl border bg-cm-card p-5"><h2 className="text-lg font-semibold">검사·치료 사례</h2>
 {cases.map((c,i)=><fieldset key={c.id} className="col-span-full grid gap-3 rounded-lg border p-4">
 <legend>검사·치료 사례 {i+1}</legend>
 <input type="hidden" name="caseKey" value={c.id}/>
 <label>사례 제목<Input required name={c.id+'-title'} defaultValue={c.title}/></label>
 <label>설명<Textarea name={c.id+'-description'} defaultValue={c.description}/></label>
 <CasePhotos c={c}/>
 <Button variant="outline" type="button" onClick={()=>setCases(cases.filter(a=>a!==c))}>사례 제거</Button>
 </fieldset>)}
 <Button variant="outline" type="button" onClick={()=>setCases([...cases,{id:crypto.randomUUID(),title:''}])}>+ 사례 추가</Button>
 </section>
 <section className="col-span-full min-w-0 rounded-xl border bg-cm-card p-5">
 <label className="flex! items-center text-lg font-semibold"><input type="checkbox" checked={rich} onChange={e=>toggle(e.target.checked)}/>추가 상세 본문 사용</label>
 {rich&&<Editor initial={d?.body} onReady={setReady}/>}</section>
 <div className="col-span-full flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={()=>router.push(list)}>목록</Button><Button type="submit" disabled={busy||rich&&!ready}>저장</Button></div>
 </form>
}
