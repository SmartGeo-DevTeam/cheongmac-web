'use server';
import {revalidatePath} from 'next/cache';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';
import {isRegisteredImage} from '@/app/_lib/resources/publication.server';
const folder='community/organizations';
const cleanup=(paths:string[])=>cleanupUnreferencedImages(paths,p=>isRegisteredImage(p,false),[folder,'community/news']);
export async function saveOrganization(form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(key:string)=>String(form.get(key)??'').trim();
 const id=get('id')||null,version=get('updated_at')||null,remove=get('operation')==='delete';
 const name=get('name'),kind=get('kind'),website=get('website')||null,phone=get('phone'),description=get('description');
 const tags=Array.from(new Set(get('tags').split(/[,\n]/).map(v=>v.trim()).filter(Boolean)));
 let valid=true;
 if(website){
  try{const u=new URL(website);valid=/^https?:\/\//.test(website)&&!u.username&&!u.password&&website.length<=2000&&!/[\s\\]/.test(website);}
  catch{valid=false;}
 }
 if(!!id!==!!version||(remove&&!id)||(!remove&&(!name||name.length>120||!kind||!valid||phone.length>60||description.length>1000||tags.length>30||tags.some(t=>t.length>50))))
  return {ok:false,message:'입력 내용과 웹사이트 주소를 확인해 주세요. 태그는 개당 50자, 최대 30개입니다.'};
 const db=createMemberClient();
 const paths={logo_path:null as string|null,photo_path:null as string|null};
 if(id){
  const {data,error}=await db.from('common_organizations').select('logo_path,photo_path').eq('id',id).eq('updated_at',version).maybeSingle();
  if(error||!data)return {ok:false,message:'목록을 새로고침해 주세요.'};
  Object.assign(paths,data);
 }
 const old=Object.values(paths).filter((p):p is string=>!!p),fresh:string[]=[];
 try{
  if(!remove)for(const key of ['logo_path','photo_path'] as const){
   if(kind==='press'&&key==='photo_path')continue;
   const file=form.get(key);
   if(file instanceof File&&file.size){
    const {path}=await uploadManagedImage(folder,file,'still');
    fresh.push(path);paths[key]=path;
   }
  }
 }catch{await cleanup(fresh);return {ok:false,message:'이미지 용량과 형식을 확인해 주세요.'};}
 const {error}=await db.rpc('admin_organization',{p_actor:access.admin.id,p_id:id,p_version:version,p_delete:remove,
  p_data:remove?{}:{kind,name,website,description,phone,tags,...paths}});
 if(error){
  if(/^(22|23|40|42)/.test(error.code))await cleanup(fresh);
  return {ok:false,message:error.code==='23503'?'연결된 소식이나 기관 구분을 확인해 주세요.':error.code==='23505'?'같은 구분에 등록된 이름입니다.':'저장하지 못했습니다. 최신 상태를 확인해 주세요.'};
 }
 await cleanup(old.filter(p=>remove||!Object.values(paths).includes(p)));
 for(const p of ['/','/guide/partner','/community/news','/admin/common/partners','/admin/common/press','/admin/common/news','/admin/audit-logs'])revalidatePath(p);
 revalidatePath('/community/news/[id]','page');
 return {ok:true,message:remove?'삭제했습니다.':'저장했습니다.'};
}

export async function savePartnerKind(form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(key:string)=>String(form.get(key)??'').trim();
 const remove=get('operation')==='delete';
 const {error}=await createMemberClient().rpc('admin_partner_kind',{
  p_actor:access.admin.id,p_code:get('code')||null,p_version:get('updated_at')||null,
  p_delete:remove,p_name:get('name'),p_color:get('color')
 });
 if(error)return {ok:false,message:error.code==='23503'?'연결된 기관의 구분을 먼저 변경해 주세요.':error.code==='23505'?'이미 등록된 구분입니다.':'입력값과 최신 상태를 확인해 주세요.'};
 for(const p of ['/','/guide/partner','/admin/common/partners','/admin/audit-logs'])revalidatePath(p);
 return {ok:true,message:remove?'삭제했습니다.':'저장했습니다.'};
}

export async function createCategory(name:string){
 const form=new FormData();
 form.set('operation','save');form.set('color','#2563eb');
 form.set('name',name);form.set('title',name);form.set('kind','group');
 const result=await savePartnerKind(form);
 if(!result.ok)return {message:result.message};
 const {data}=await createMemberClient().from('organization_kinds').select('code').eq('name',name).single();
 return data?{id:String(data.code)}:{message:'등록 결과를 확인해 주세요.'};
}
