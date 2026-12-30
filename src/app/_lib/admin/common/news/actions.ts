'use server';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';
import {isRegisteredImage} from '@/app/_lib/resources/publication.server';
import {parseBody} from '../parse-editor';
import {newsGroups} from './queries.server';
import {revalidatePath} from 'next/cache';
const cleanup=(p:string)=>cleanupUnreferencedImages([p],path=>isRegisteredImage(path,false),['community/news']);
export async function saveCommunityNews(form:FormData){
 const access=await checkAdminAccess();if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(k:string)=>String(form.get(k)??'').trim();
 const rawId=get('id'),id=rawId?Number(rawId):null,version=get('updated_at')||null,remove=get('operation')==='delete';
 const category=get('category'),title=get('title'),excerpt=get('excerpt'),body=get('body'),published_date=get('published_date'),outlet_id=get('outlet_id')||null,article_url=get('article_url')||null;
 const image_alt=get('image_alt');
 if(!remove&&!parseBody(body))return {ok:false,message:'본문 내용을 확인해 주세요. 본문은 420KB까지 지원합니다.'};
 const validId=id===null||Number.isSafeInteger(id)&&id>0&&id<=2147483647;
 let validUrl=true;
 if(article_url){try{const u=new URL(article_url);validUrl=article_url.length<=2000&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{validUrl=false;}}
 if(!validId||!!id!==!!version||(remove&&!id)||(!remove&&(!(await newsGroups()).some(g=>g.code===category)||!title||title.length>200||excerpt.length>1000||(outlet_id&&!/^[a-f0-9-]{36}$/.test(outlet_id))||!/^\d{4}-\d{2}-\d{2}$/.test(published_date)||!validUrl)))return {ok:false,message:'입력값을 확인해 주세요.'};
 const db=createMemberClient();let old:string|null=null,fresh:string|null=null;
 if(id){const {data,error}=await db.from('community_news_content').select('image_path').eq('id',id).eq('updated_at',version).maybeSingle();if(error||!data)return {ok:false,message:'최신 상태를 확인해 주세요.'};old=data.image_path;}
 if(!remove){try{const file=form.get('image');if(file instanceof File&&file.size)fresh=(await uploadManagedImage('community/news',file,'still')).path;}catch{if(fresh)await cleanup(fresh);return {ok:false,message:'이미지 형식 또는 용량을 확인해 주세요.'};}}

 const image_path=fresh||old;
 const {error}=await db.rpc('admin_save_community_news',{p_actor:access.admin.id,p_id:id,p_version:version,p_delete:remove,p_data:remove?{}:{category,outlet_id,image_alt,clear_demo:!!fresh,title,excerpt,body,published_date,article_url,image_path,is_pinned:get('is_pinned')==='on',is_published:get('is_published')==='on'}});
 if(error){if(fresh&&/^22|^23|^40|^42/.test(error.code))await cleanup(fresh);return {ok:false,message:'저장하지 못했습니다. 입력값 또는 최신 상태를 확인해 주세요.'};}
 if(old&&(remove||old!==image_path))await cleanup(old);
 for(const p of ['/','/admin/common/news','/admin/audit-logs','/community/news','/community/notice'])revalidatePath(p);
 revalidatePath('/community/news/[id]','page');revalidatePath('/community/notice/[id]','page');
 return {ok:true,message:remove?'삭제했습니다.':'저장했습니다.'};
}

export async function saveNewsGroup(form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(key:string)=>String(form.get(key)??'').trim();
 const name=get('name'),color=get('color');
 if(!name||name.length>40||!/^#[0-9a-f]{6}$/.test(color))return {ok:false,message:'이름과 색상을 확인해 주세요.'};
 const {error}=await createMemberClient().rpc('admin_news_category',{
   p_actor:access.admin.id,p_code:get('code')||null,p_version:get('updated_at')||null,p_name:name,p_color:color
 });
 if(error)return {ok:false,message:error.code==='23505'?'이미 등록된 구분입니다.':'저장하지 못했습니다. 최신 상태를 확인해 주세요.'};
 for(const path of ['/','/admin/common/news','/admin/audit-logs','/community/news','/community/notice'])revalidatePath(path);
 revalidatePath('/community/news/[id]','page');
 return {ok:true,message:'구분을 저장했습니다.'};
}

export async function createCategory(name:string){
 const form=new FormData();
 form.set('operation','save');form.set('color','#2563eb');
 form.set('name',name);form.set('title',name);form.set('kind','group');
 const result=await saveNewsGroup(form);
 if(!result.ok)return {message:result.message};
 const {data}=await createMemberClient().from('news_categories').select('code').eq('name',name).single();
 return data?{id:String(data.code)}:{message:'등록 결과를 확인해 주세요.'};
}
