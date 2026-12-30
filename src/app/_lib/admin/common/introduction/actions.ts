'use server';
import {revalidatePath} from 'next/cache';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';
import {isRegisteredImage} from '@/app/_lib/resources/publication.server';
import {groups,names,type Kind} from './model';
const fail=(message:string)=>({ok:false,message});
const cleanup=(paths:string[])=>cleanupUnreferencedImages(paths,p=>isRegisteredImage(p,false),['introduction']);
export async function saveEntry(form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return fail('권한이 없습니다.');
 const get=(k:string)=>String(form.get(k)??'').trim();
 const kind=get('kind') as Kind,id=get('id')||null,version=get('updated_at')||null,op=get('operation');
 if(!Object.hasOwn(names,kind)||!['save','delete','up','down'].includes(op)||!!id!==!!version||(!id&&op!=='save'))return fail('잘못된 요청입니다.');
 const page=groups.history.some(k=>k===kind)?'history':'social';
 const db=createMemberClient();
 if(kind==='event'){
  if(op!=='save'&&op!=='delete')return fail('잘못된 요청입니다.');
  const {error}=await db.rpc('admin_history_event',{p_actor:access.admin.id,p_id:id,p_version:version,p_operation:op,p_date:get('reference_date')||null,p_body:get('description')});
  if(error)return fail(error.code==='40001'?'다른 변경이 있습니다. 새로고침해 주세요.':'기준일과 내용을 확인해 주세요.');
  for(const path of ['/admin/common/history','/about/introduction/history','/admin/audit-logs'])revalidatePath(path);
  return {ok:true,message:'저장했습니다.'};
 }
 const images:{image_path:string|null;desktop_path:string|null}={image_path:null,desktop_path:null};
 if(id){
  const {data,error}=await db.from('introduction_entries').select('image_path,desktop_path').eq('id',id).eq('updated_at',version).eq('kind',kind).maybeSingle();
  if(error||!data)return fail('변경된 자료입니다. 새로고침해 주세요.');
  Object.assign(images,data);
 }
 const old=Object.values(images).filter((p):p is string=>!!p),fresh:string[]=[];
 const date=get('reference_date');
 const title=kind==='year'?get('year'):get('title');
 const description=kind==='year'?'':get('description');
 if(op==='save'){
  if(kind==='activity'&&!get('parent_id'))return fail('구분을 선택해 주세요.');
  if(!title)return fail('제목을 확인해 주세요.');
  try{
   for(const key of ['image_path','desktop_path'] as const){
    if(kind==='group'||(key==='desktop_path'&&kind!=='era'))continue;
    const f=form.get(key);
    if(f instanceof File&&f.size){
     images[key]=(await uploadManagedImage('introduction',f,'still')).path;
     fresh.push(images[key]);
     if(kind==='year')images.desktop_path=null;
    }
   }
  }catch{await cleanup(fresh);return fail('이미지 형식 및 용량을 확인해 주세요.');}
 }
 const {error}=await db.rpc('admin_introduction',{p_actor:access.admin.id,p_id:id,p_version:version,p_operation:op,
  p_data:{kind,title,sort_order:1,reference_date:date||null,color:get('color')||null,years:form.getAll('years'),neighbor:get('neighbor'),neighbor_version:get('neighbor_version'),description:description||null,parent_id:get('parent_id')||null,...images}});
 if(error){
  if(/^(22|23|40|42)/.test(error.code))await cleanup(fresh);
  if(kind==='year'&&error.code==='22008')return fail('2월 29일 연혁이 있습니다. 날짜를 먼저 변경해 주세요.');
  return fail(error.code==='40001'?'변경된 자료입니다. 새로고침해 주세요.':error.code==='23505'?'이미 등록한 연도 또는 구분입니다.':error.code==='23503'?'연결된 항목을 확인해 주세요.':'입력값과 이미지를 확인해 주세요.');
 }
 await cleanup(old.filter(path=>op==='delete'||!Object.values(images).includes(path)));
 for(const path of ['/admin/common/'+page,'/about/introduction/'+page,'/admin/audit-logs'])revalidatePath(path);
 return {ok:true,message:'저장했습니다.'};
}

export async function createCategory(name:string){
 const form=new FormData();
 form.set('operation','save');form.set('color','#2563eb');
 form.set('name',name);form.set('title',name);form.set('kind','group');
 const result=await saveEntry(form);
 if(!result.ok)return {message:result.message};
 const {data}=await createMemberClient().from('introduction_entries').select('id').eq('kind','group').eq('title',name).single();
 return data?{id:String(data.id)}:{message:'등록 결과를 확인해 주세요.'};
}
