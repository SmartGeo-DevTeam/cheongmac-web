'use server';
import {parseBody} from '../parse-editor';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {revalidatePath} from 'next/cache';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';
import {isRegisteredImage} from '@/app/_lib/resources/publication.server';
import {equipmentGroups,feeGroups,feeFields} from './model';
import type {EquipmentType,EquipmentCaseType} from '@/app/_data/about/equipment/equipment';

const cleanup=(paths:string[])=>cleanupUnreferencedImages(paths,p=>isRegisteredImage(p,false),['equipment']);
export async function saveCatalog(form:FormData){
 const fail=(message:string)=>({ok:false,message});
 const access=await checkAdminAccess();
 if(!access.ok)return fail('권한이 없습니다.');
 const db=createMemberClient();
 const get=(k:string)=>String(form.get(k)??'').trim();
 const kind=get('kind'),section=get('section'),id=get('id')||null,version=get('updated_at')||null,remove=get('operation')==='delete';
 if(!['equipment','non-covered-fees'].includes(kind)||!!id!==!!version||remove&&!id)return fail('요청을 확인하세요.');
 let old:EquipmentType|undefined,previous:string[]=[];
 if(id){
  const {data,error}=await db.from('hospital_catalog').select('payload,assets').eq('id',id).eq('kind',kind).eq('updated_at',version).maybeSingle();
  if(error||!data)return fail('목록을 새로고침하세요.');
  if(kind==='equipment')old=data.payload;
  previous=data.assets;
 }
 const fresh:string[]=[],assets:string[]=[];
 async function image(key:string,existing?:string){
  const f=form.get(key);
  if(f instanceof File&&f.size){
   const {path}=await uploadManagedImage('equipment',f,'still');
   fresh.push(path);assets.push(path);return '/api/resources/'+path;
  }
  if(existing?.startsWith('/api/resources/'))assets.push(existing.slice(15));
  return existing;
 }
 const order=Number(get('sort_order'));
 let payload:object={};
 if(!remove){
  if(!Number.isSafeInteger(order)||order<0||order>100000||!(kind==='equipment'?equipmentGroups:feeGroups).some(([v])=>v===section))return fail('분류와 순서를 확인하세요.');
  if(kind==='non-covered-fees'){
   const fee=Object.fromEntries(Object.keys(feeFields).map(k=>[k,get(k)]));
   const date=new Date(fee.updatedAt);
   const amounts=fee.price.split(/[~-]/).map(v=>v.trim());
   const validPrice=amounts.length<=2&&amounts.every(v=>/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v))&&
    (amounts.length===1||Number(amounts[0].replaceAll(',',''))<=Number(amounts[1].replaceAll(',','')));
   if(!fee.name||!validPrice||!['','O','X'].includes(fee.materialIncluded)||!['','O','X'].includes(fee.medicationIncluded)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==fee.updatedAt)return fail('명칭, 비용, 최종변경일을 확인하세요.');
   fee.updatedAt=fee.updatedAt.replaceAll('-','.');
   payload=fee;
  }else{
   const body=get('body');if(body&&!parseBody(body))return fail('상세 본문 내용을 확인하세요.');
   const slug=get('slug'),title=get('title'),model=get('model');
   if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)||!title||!model)return fail('장비 URL, 이름, 모델명을 확인하세요.');
   const lines=(key:string)=>get(key).split('\n').map(s=>s.trim()).filter(Boolean);
   const cases:EquipmentCaseType[]=[];
   try{
    const cover=await image('cover',old?.image);
    if(!cover)throw Error();
    for(const key of new Set(form.getAll('caseKey').map(String))){
     const prior=old?.detail?.cases?.find(c=>c.id===key);
     const images=[];
     for(const index of new Set(form.getAll(key+'-index').map(String))){
      if(!/^[0-9]{1,6}$/.test(index))throw Error();
      const i=Number(index);
      const src=await image(key+'-image-'+i,prior?.images?.[i]?.src??(i===0?prior?.image:undefined));
      if(src)images.push({id:String(i),src,alt:get(key+'-alt-'+i),label:get(key+'-label-'+i)});
     }
     if(!get(key+'-title'))throw Error();
     cases.push({id:key,title:get(key+'-title'),description:get(key+'-description'),images});
    }
    payload={id:slug,category:section,title,model,image:cover,imageAlt:get('imageAlt'),detail:{body,englishName:get('englishName'),description:get('description'),highlights:lines('highlights'),diseases:lines('diseases'),cases}};
   }catch{await cleanup(fresh);return fail('대표 이미지와 사례 제목, 이미지 형식 및 용량을 확인하세요.');}
  }
 }
 const {error}=await db.rpc('admin_catalog_write',{actor:access.admin.id,record_id:id,version_at:version,board:kind,remove,details:{section,sort_order:order,payload,assets}});
 if(error){
  if(/^(22|23|40|42)/.test(error.code))await cleanup(fresh);
  return fail(error.code==='23505'?'이미 사용 중인 장비 URL입니다.':'저장하지 못했습니다. 새로고침 후 확인하세요.');
 }
 await cleanup(previous.filter(p=>!assets.includes(p)));
 revalidatePath('/admin/common/'+kind);
 if(kind==='equipment')revalidatePath('/about/equipment','layout');else revalidatePath('/non-covered-fees');
 return {ok:true,message:'저장했습니다.'};
}
