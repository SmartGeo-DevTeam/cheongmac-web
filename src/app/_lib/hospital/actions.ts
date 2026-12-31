'use server';
import {revalidatePath,updateTag} from 'next/cache';
import {checkAdminAccess} from '@/app/_lib/auth/admin-authorization.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {cleanupUnreferencedImages} from '@/app/_lib/images/cleanup.server';
import {isRegisteredImage} from '@/app/_lib/resources/publication.server';

import {fields,type Info,type Facility} from './model';

const clean=(paths:string[])=>cleanupUnreferencedImages(paths,p=>isRegisteredImage(p,false),['tour']);
function settings(get:(k:string)=>string){
 const h=Object.fromEntries(Object.keys(fields).map(k=>[k,get(k)])) as Info;
 for(const [k,value] of Object.entries(h)){
  if(!value&&k!=='extra')throw Error(fields[k as keyof Info]+' 값을 입력하세요.');
  if(['navermap','kakaomap','tmap','googlemap','youtube','instagram','naver-blog','naver-talktalk'].includes(k)){
   if(value==='/'&&['youtube','instagram','naver-blog','naver-talktalk'].includes(k))continue;
   let url;
   try{url=new URL(value)}catch{throw Error('링크 주소를 확인하세요.')}
   if(url.protocol!=='https:'||url.username||url.password)throw Error('HTTPS 링크를 입력하세요.');
  }
 }
 if(![h.phone,h.fax].every(v=>/^\+?[0-9][0-9 ()-]{6,22}$/.test(v)))throw Error('전화번호와 팩스를 확인하세요.');
 if(!(+h.lat>=-90&&+h.lat<=90&&+h.lng>=-180&&+h.lng<=180))throw Error('지도 좌표를 확인하세요.');
 return h;
}
export async function writeDirectory(form:FormData){
 const fail=(message:string)=>({ok:false,message});
 const access=await checkAdminAccess();
 if(!access.ok)return fail('권한이 없습니다.');
 const get=(k:string)=>String(form.get(k)??'').trim();
 const board=get('board'),id=get('id')||null,version=get('version')||null,op=get('op')||'save';
 if(!['hospital-info','floors','facilities','facility-types'].includes(board)||!['up','down','save','delete'].includes(op)||!!id!==!!version||(!id&&op!=='save'))return fail('요청을 확인하세요.');
 const db=createMemberClient(),fresh:string[]=[],assets:string[]=[];
 let previous:string[]=[],old:Facility|undefined;
 if(id){
  const {data,error}=await db.from('hospital_directory').select('assets,payload').eq('board',board).eq('id',id).eq('updated_at',version).single();
  if(error)return fail('목록을 새로고침한 후 다시 시도하세요.');
  previous=data.assets;old=data.payload;
 }
 const lines=(s:string)=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 let payload:object={};
 if(op==='save'){
  if(board==='hospital-info'){
   try{const previousInfo=old as unknown as Info;
    payload=settings(k=>['opened','departments','specialty','scale'].includes(k)?previousInfo[k as keyof Info]:get(k))}catch(e){return fail((e as Error).message)}
  }else if(board==='facility-types'){
   const name=get('name'),color=get('color');
   if(!name||name.length>50||!/^#[0-9a-f]{6}$/i.test(color))return fail('구분과 색상을 확인하세요.');
   payload={name,color};
  }else if(board==='floors'){
   const floor=get('floor').toUpperCase(),label=get('label'),title=get('title'),descriptions=lines(get('descriptions'));
   if(!floor||floor.length>8||!label||!title||!descriptions.length)return fail('층 정보와 안내 내용을 입력하세요.');
   payload={floor,label,title,descriptions};
  }else{
   const name=get('name'),category=get('category');
   if(!get('parent_id')||!name||!category)return fail('시설명, 층과 구분을 확인하세요.');
   const info=form.getAll('label').map((label,i)=>({label:String(label).trim(),values:lines(String(form.getAll('values')[i]??''))})).filter(x=>x.label||x.values.length);
   if(info.some(x=>!x.label||!x.values.length))return fail('상세 안내 항목의 제목과 내용을 입력하세요.');
   const upload=async(f:File)=>{const {path}=await uploadManagedImage('tour',f,'still');fresh.push(path);return '/api/resources/'+path};
   const file=form.get('thumbnail');
   try{
    const thumbnail=file instanceof File&&file.size?await upload(file):old?.thumbnail;
    if(!thumbnail)return fail('대표 이미지를 등록하세요.');
    const images=old?.detail?.images?.length?old.detail.images.map(url=>url===old.thumbnail?thumbnail:url):[thumbnail];
    for(const url of new Set([thumbnail,...images]))if(url.startsWith('/api/resources/tour/'))assets.push(url.slice(15));
    payload={name,category,thumbnail,searchKeywords:get('keywords').split(',').map(s=>s.trim()).filter(Boolean),
     detail:{title:get('title')||name,images,description:get('description'),info}};
   }catch{await clean(fresh);return fail('이미지 형식과 용량을 확인하세요.')}
  }
 }
 const {error}=await db.rpc('admin_directory_write',{p_actor:access.admin.id,p_board:board,p_id:id,p_version:version,p_op:op,
  p_data:{payload,assets,parent_id:board==='facilities'?get('parent_id'):null,neighbor:get('neighbor'),stamp:get('stamp')}});
 if(error){
  if(/^(22|23|40|42)/.test(error.code))await clean(fresh);
  return fail(error.code==='23503'?'연결된 시설과 층 정보를 확인하세요.':error.code==='23505'?'이미 등록된 층 또는 시설 구분입니다.':'저장하지 못했습니다. 새로고침 후 다시 시도하세요.');
 }
 if(board==='hospital-info'){updateTag('hospital-info');revalidatePath('/','layout')}
 else{
  revalidatePath('/about/tour','layout');
  revalidatePath('/admin/common/floors');revalidatePath('/admin/common/facilities');
  if(op==='delete'||op==='save')await clean(previous.filter(x=>!assets.includes(x)));
 }
 return {ok:true,message:'저장했습니다.'};
}
