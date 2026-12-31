import 'server-only';
import {connection} from 'next/server';
import {asset} from '../organizations/model';
import {cache} from 'react';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import type {NewsRecord} from './model';
import type {NewsItem} from '@/app/_data/community/news/news';
import type {NoticeItemType} from '@/app/_data/community/notice/notices';
import {noImage} from '@/app/_lib/community/cases/reviews.server';
const records=cache(async (publicOnly:boolean,notice?:boolean)=>{
 // Wait for an actual request before Supabase wraps Next's fetch.
 if(publicOnly)await connection();
 const db=createMemberClient(),all:NewsRecord[]=[];
 for(let start=0;;start+=100){
  let q=db.from('community_news_content').select(notice===true?'*':'*,outlet:common_organizations(name,logo_path)');
  if(publicOnly)q=q.eq('is_published',true);
  if(notice!==undefined)q=notice?q.eq('category','notice'):q.neq('category','notice');
  const {data,error,status}=await q.order('is_pinned',{ascending:false}).order('published_date',{ascending:false}).order('id',{ascending:false}).range(start,start+99);
  if(error){if(publicOnly){console.error('Community news query failed',{section:notice?'notice':'news',status,code:error.code||'NO_CODE',offset:start});return [];}throw Error('청맥 소식 조회 실패. SQL 048 적용 여부를 확인해 주세요.');}
  all.push(...data as unknown as NewsRecord[]);if(data.length<100)return all;
 }
});
export async function listCommunityNews(){await requireAdmin();return records(false);}

import {NEWS_ITEMS} from '@/app/_data/community/news/news';
import {demoNotices} from '@/app/_data/community/notice/notices';
import type {NewsGroup} from './model';
export const newsGroups=cache(async ():Promise<NewsGroup[]>=>{
 await connection();
 const {data,error}=await createMemberClient().from('news_categories').select('code,name,color,updated_at').order('created_at').order('code');
 if(error)throw Error('구분 조회 실패. SQL 047 적용 여부를 확인해 주세요.');
 return data;
});
import {parseBody} from '../parse-editor';
const src=(r:NewsRecord)=>r.image_path?'/api/resources/'+r.image_path:undefined;
export async function getNewsEdit(id:number){
 await requireAdmin();
 const {data,error}=await createMemberClient().from('community_news_content').select('*').eq('id',id).maybeSingle();
 if(error)throw Error('소식 조회 실패');return data as NewsRecord|null;
}
export const getPublishedNotices=cache(async ():Promise<NoticeItemType[]> => (await records(true,true)).map(r=>{
 const demo=demoNotices.find(x=>x.id===r.demo_key);
 return {id:String(r.id),category:demo?.category??'notice',title:r.title,date:r.published_date,isPinned:r.is_pinned,
 detail:{rich:parseBody(r.body)??undefined,image:src(r)??demo?.detail?.image,imageAlt:r.image_alt||r.title,paragraphs:r.body.split(/\n\s*\n/).filter(Boolean)},
 ...(r.article_url?{href:r.article_url,isExternal:true}:{})};
}));
export const getPublishedNews=cache(async ():Promise<NewsItem[]> => {
 const [groups, posts] = await Promise.all([newsGroups(), records(true,false)]);
 return posts.map(r=>{
 const demo=NEWS_ITEMS.find(x=>String(x.id)===r.demo_key),image=src(r)??demo?.imageSrc,rich=parseBody(r.body)??undefined;
 return {id:r.id,category:r.category==='press'||r.category==='inside'?r.category:'news',categoryLabel:groups.find(g=>g.code===r.category)?.name,title:r.title,excerpt:r.excerpt,date:r.published_date.replaceAll('-','.'),imageSrc:image??noImage,source:r.outlet?.name||r.source||undefined,sourceLogoSrc:asset(r.outlet?r.outlet.logo_path:r.logo_path),originalArticleUrl:r.article_url??undefined,rich,
 content:{blocks:[...(image?[{type:'image' as const,src:image,alt:r.image_alt||r.title}]:[]),...(rich?[]:r.body.split(/\n\s*\n/).filter(Boolean).map(text=>({type:'paragraph' as const,text})))]}};
});});
export async function homeNews(){
 await connection();
 const [{data,error}, groups] = await Promise.all([
  createMemberClient().from('community_news_content')
  .select('id,title,excerpt,published_date,article_url')
  .eq('category','notice').eq('is_published',true)
  .order('published_date',{ascending:false}).order('id',{ascending:false}).limit(12),
  newsGroups(),
 ]);
 if(error){console.error('Home notices query failed',error.code);return [];}
 const category=groups.find(g=>g.code==='notice')?.name??'공지사항';
 return data.map(r=>({id:r.id,title:r.title,description:r.excerpt,date:r.published_date,category,href:r.article_url||'/community/notice/'+r.id}));
}
