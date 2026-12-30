import 'server-only';
import {connection} from 'next/server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {groups,photoUrl,type Entry,type PageKey} from './model';

async function entries(page:PageKey){
 await connection();
 const db=createMemberClient(),rows:Entry[]=[];
 for(let start=0;;start+=100){
  const {data,error}=await db.from('introduction_entries').select('*').in('kind',[...groups[page]])
   .order('sort_order').order('created_at').order('id').range(start,start+99);
  if(error)throw Error('병원 소개 자료 조회 실패. SQL 054를 확인해 주세요.');
  rows.push(...data);
  if(data.length<100){
   if(page==='history'){
    const years=rows.filter(y=>y.kind==='year');
    for(const year of years){
     year.image_path=year.desktop_path||year.image_path;
     year.desktop_path=null;
    }
    for(let offset=0;;offset+=100){
     const events=await db.from('history_events').select('*').order('reference_date',{ascending:false})
      .order('sort_order').order('created_at').order('id').range(offset,offset+99);
     if(events.error)throw Error('연혁 목록 조회 실패. SQL 055를 확인해 주세요.');
     for(const event of events.data){
      const year=years.find(y=>y.id===event.year_id);
      if(year)rows.push({...year,...event,kind:'event',parent_id:year.id});
     }
     if(events.data.length<100)break;
    }
    for(const era of rows.filter(x=>x.kind==='era')){
     const titles=years.filter(y=>y.parent_id===era.id).map(y=>y.title).sort();
     era.period=titles.length>1?titles[0]+" ~ "+titles.at(-1):titles[0]||"";
    }
    rows.sort((a,b)=>(b.reference_date||b.period?.slice(-4)||'').localeCompare(a.reference_date||a.period?.slice(-4)||''));
   }
   return rows;
  }
 }
}
export async function adminEntries(page:PageKey){
 await requireAdmin();
 return entries(page);
}
export async function historyData(){
 const rows=await entries('history');
 return rows.filter(r=>r.kind==='era'&&r.period).map(r=>({
  id:r.anchor||r.id,title:r.title,desc:r.description!,period:r.period!,
  background:{mobile:photoUrl(r.image_path),desktop:photoUrl(r.desktop_path)},
  items:rows.filter(y=>y.parent_id===r.id).sort((a,b)=>Number(b.title)-Number(a.title))
   .map(y=>({year:Number(y.title),image:photoUrl(y.image_path),events:rows.filter(e=>e.kind==='event'&&e.parent_id===y.id).map(e=>e.description!)}))
 }));
}
export async function socialData(){
 const rows=await entries('social');
 const card=(r:Entry)=>({id:r.id,title:r.title,imgUrl:photoUrl(r.image_path)});

 return {
  message:{imgUrl:'/introduction/social/hands.png',title:'마음을 나누는 일, 나눔으로 잇는 건강한 지역사회',desc:'우리의 작은 실천이 모여\n따뜻한 세상을\n연결한다고 믿습니다.'},
  recents:rows.filter(r=>r.kind==='activity'&&r.reference_date).sort((a,b)=>b.reference_date!.localeCompare(a.reference_date!)).slice(0,7).map(r=>({...card(r),date:r.reference_date!.replaceAll('-','.')})),
  activities:rows.filter(r=>r.kind==='group').map(r=>({
   id:r.id,title:r.title,color:r.color,desc:r.description||'',items:rows.filter(a=>a.parent_id===r.id).map(card)
  })).filter(g=>g.items.length)
 };
}
