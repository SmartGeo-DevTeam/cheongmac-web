import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {consultationList} from '@/app/_lib/community/consultation/queries.server';
import {getMedicalFields} from '@/app/_lib/navigation/navigation.server';

export default async function ConsultationSidebar({item}:{item:{id:number;category:string}}){
 const [{fields},rows]=await Promise.all([getMedicalFields(),consultationList('public')]);
 const field=fields.find(f=>f.id===item.category);
 const score=(id:string)=>id===item.category?2:field&&fields.find(f=>f.id===id)?.group===field.group?1:0;
 const related=rows.filter(r=>r.id!==item.id).sort((a,b)=>score(b.category)-score(a.category)).slice(0,3);
 return <section className="mt-15 xl:mt-0"><h2 className="text-xl font-bold xl:text-pc-heading-1">관련 콘텐츠</h2>
 <p className="mt-2 text-secondary">함께 읽어볼 공개 상담</p>
 <ul className="mt-5 space-y-3">{related.map(r=><li key={r.id}>
 <Link className="flex items-center justify-between gap-3 rounded-xl bg-subtle px-5 py-4" href={'/community/consultation/'+r.id}>
 <span><span className="mb-2 block text-sm text-brand">{fields.find(f=>f.id===r.category)?.label??'기타'}</span>{r.title}</span>
 <ArrowUpRight className="size-8 shrink-0 rounded-full bg-white p-1.5"/></Link></li>)}</ul>
 <Link className="mt-6 block font-bold text-brand" href={'/community/consultation?category='+encodeURIComponent(item.category)}>{field?.label??'기타'} 상담 더보기 →</Link></section>
}
