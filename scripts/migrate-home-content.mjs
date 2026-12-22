import nextEnv from '@next/env';
import { createClient } from '@supabase/supabase-js';
import { BlobServiceClient } from '@azure/storage-blob';
import { createHash } from 'node:crypto';
import { optimizeImage } from '../src/app/_lib/images/optimize.server.ts';
nextEnv.loadEnvConfig(process.cwd());
const apply=process.argv.includes('--apply');
const env=process.env;
if(env.AZURE_STORAGE_CONTAINER!=='resources'||!env.AZURE_STORAGE_CONNECTION_STRING||!env.NEXT_PUBLIC_SUPABASE_URL||!env.SUPABASE_SECRET_KEY) throw Error('Missing expected environment configuration');
const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
async function read(q){const {data,error}=await q;if(error)throw Error(error.message);return data;}
// Resolve the operator through Auth Admin, then verify using the existing protected RPC.
const email=process.env.MIGRATION_ADMIN_EMAIL?.trim().toLowerCase();
if(!email)throw Error('Set MIGRATION_ADMIN_EMAIL to your existing super_admin email');
let actor;
for(let page=1;page<=1000;page++){
 const result=await read(db.auth.admin.listUsers({page,perPage:100}));
 const user=result.users.find(u=>u.email?.toLowerCase()===email);
 if(user){actor=user.id;break;}
 if(result.users.length<100)break;
}
if(!actor)throw Error('Migration operator not found');
const verified=await read(db.rpc('admin_list_members',{p_actor:actor,p_admins:true,p_page:1,p_focus:actor}));
if(!verified.rows?.some(r=>r.id===actor&&r.role==='super_admin'&&r.google===true))throw Error('Active Google super_admin required');
const rows=await read(db.from('home_hero_slides').select('*').order('id'));
const popups=await read(db.from('home_cover_popups').select('id,title,is_active,sort_order'));
const audits=await read(db.from('admin_content_audit_logs').select('entity_id').eq('entity','home_hero_slides').limit(1));
const ids=['hero-1','hero-2','hero-3'];
const activate=rows.length===3&&ids.every(id=>rows.some(r=>r.id===id&&!r.is_active))&&audits.length===0;
const container=BlobServiceClient.fromConnectionString(env.AZURE_STORAGE_CONNECTION_STRING).getContainerClient('resources');
if((await container.getProperties()).blobPublicAccess)throw Error('resources must be private');
const hash=b=>createHash('sha256').update(b).digest('hex');
const images=new Map();
for(const r of rows)for(const key of ['desktop_asset_path','mobile_asset_path']){
 const path=r[key]; if(!/^home\/slides\/(desktop\/home-cover-desktop-[123]|mobile\/home-cover-mobile-1)\.png$/.test(path)||images.has(path))continue;
 const source=container.getBlobClient(path);const p=await source.getProperties();if(p.contentType!=='image/png'||!p.contentLength||p.contentLength>10485760||!p.etag)throw Error('Invalid source '+path);
 const bytes=await source.downloadToBuffer(0,p.contentLength,{conditions:{ifMatch:p.etag}});
 const result=await optimizeImage(new File([bytes],path.split('/').pop(),{type:'image/png'}),key==='desktop_asset_path'?'heroDesktop':'heroMobile');
 const dest=path.replace(/\.png$/,`-${hash(result.bytes).slice(0,16)}.webp`);const blob=container.getBlockBlobClient(dest);
 images.set(path,{dest,blob,bytes:result.bytes});console.log(`${path}: ${bytes.length} -> ${result.bytes.length} bytes`);
}
console.table(popups);console.table(rows.map(r=>({id:r.id,title:r.title,active:r.is_active,order:r.sort_order})));console.log('Restore original slide activation:',activate);
if(!apply){console.log('DRY RUN: no writes. Use --apply after reviewing.');process.exit(0);}
for(const {dest,blob,bytes} of images.values()){
 if(!await blob.exists())await blob.uploadData(bytes,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'image/webp'}});
 const p=await blob.getProperties();if(p.contentType!=='image/webp'||hash(await blob.downloadToBuffer())!==hash(bytes))throw Error('Verification failed '+dest);
}
for(const r of rows){const data={...r,desktop_asset_path:images.get(r.desktop_asset_path)?.dest??r.desktop_asset_path,mobile_asset_path:images.get(r.mobile_asset_path)?.dest??r.mobile_asset_path};
 if(activate){data.is_active=true;data.sort_order=ids.indexOf(r.id)+1;}
 if(data.desktop_asset_path===r.desktop_asset_path&&data.mobile_asset_path===r.mobile_asset_path&&!activate)continue;
 await read(db.rpc('admin_mutate_home_slide',{p_actor:actor,p_id:r.id,p_version:r.updated_at,p_operation:'save',p_data:data}));console.log('PASS DB',r.id);
}
console.log('PASS: migration finished. Original PNGs and assets retained.');
