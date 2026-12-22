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
const service=BlobServiceClient.fromConnectionString(env.AZURE_STORAGE_CONNECTION_STRING);
const container=service.getContainerClient('resources');
const original=service.getContainerClient('assets');
if((await container.getProperties()).blobPublicAccess)throw Error('resources must be private');
const hash=b=>createHash('sha256').update(b).digest('hex');
const rows=()=>read(db.from('home_hero_slides').select('id,desktop_asset_path,mobile_asset_path,is_active'));
const plan=[];
for(const name of ['desktop-1','desktop-2','desktop-3','mobile-1']){
 const filename=`home-cover-${name}.png`;
 const path=`home/slides/${name.split('-')[0]}/${filename}`;
 const blob=container.getBlobClient(path);
 if(!await blob.exists()){console.log('SKIP already absent',path);continue;}
 const p=await blob.getProperties();
 if(p.contentType!=='image/png'||!p.etag||!p.contentLength||p.contentLength>10485760)throw Error('Invalid PNG '+path);
 const bytes=await blob.downloadToBuffer(0,p.contentLength,{conditions:{ifMatch:p.etag}});
 const backup=original.getBlobClient(`static/images/${filename}`);
 if(hash(await backup.downloadToBuffer())!==hash(bytes))throw Error('Original backup mismatch '+path);
 const result=await optimizeImage(new File([bytes],filename,{type:'image/png'}),name.startsWith('desktop')?'heroDesktop':'heroMobile');
 const dest=path.replace(/\.png$/,`-${hash(result.bytes).slice(0,16)}.webp`);
 const webp=container.getBlobClient(dest);
 const wp=await webp.getProperties();
 if(wp.contentType!=='image/webp'||hash(await webp.downloadToBuffer())!==hash(result.bytes))throw Error('WebP verification failed '+dest);
 const current=await rows();
 if(current.some(r=>r.desktop_asset_path===path||r.mobile_asset_path===path))throw Error('PNG still referenced '+path);
 if(!current.some(r=>r.desktop_asset_path===dest||r.mobile_asset_path===dest))throw Error('Replacement not referenced '+dest);
 plan.push({path,blob,etag:p.etag,dest});console.log('PASS verified replacement and original backup:',path);
}
if(!apply){console.log('DRY RUN: no deletes. Candidates:',plan.length);process.exit(0);}
for(const {path,blob,etag,dest} of plan){
 const current=await rows();
 if(current.some(r=>r.desktop_asset_path===path||r.mobile_asset_path===path)||!current.some(r=>r.desktop_asset_path===dest||r.mobile_asset_path===dest))throw Error('References changed '+path);
 await blob.deleteIfExists({conditions:{ifMatch:etag}});
 if(await blob.exists())throw Error('Delete verification failed '+path);
 console.log('PASS deleted',path);
}
console.log('PASS cleanup finished; original assets untouched');
