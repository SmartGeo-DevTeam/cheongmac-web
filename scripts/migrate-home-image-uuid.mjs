import nextEnv from '@next/env';
import { createClient } from '@supabase/supabase-js';
import { BlobServiceClient } from '@azure/storage-blob';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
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
const container=BlobServiceClient.fromConnectionString(env.AZURE_STORAGE_CONNECTION_STRING).getContainerClient('resources');
if((await container.getProperties()).blobPublicAccess)throw Error('resources must be private');
const rows=()=>read(db.from('home_hero_slides').select('*').order('id'));
const keys=['desktop_asset_path','mobile_asset_path'];
const refs=(rs,path)=>rs.some(r=>keys.some(k=>r[k]===path));
const legacy=/^home\/slides\/(desktop\/home-cover-desktop-[123]|mobile\/home-cover-mobile-1)-[a-f0-9]{16}\.webp$/;
const uuid=/^home\/slides\/(desktop|mobile)\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp$/;
const hash=b=>createHash('sha256').update(b).digest('hex');
const journal=join(homedir(),'Downloads','cheongmac-home-uuid-journal.json');
const initial=await rows();
const paths=[...new Set(initial.flatMap(r=>keys.map(k=>r[k])).filter(p=>legacy.test(p)))];
let plan=existsSync(journal)?JSON.parse(readFileSync(journal,'utf8')):paths.map(old=>({old,next:old.slice(0,old.lastIndexOf('/')+1)+randomUUID()+'.webp'}));
if(!Array.isArray(plan)||plan.some(x=>!legacy.test(x.old)||!uuid.test(x.next)||x.old.split('/').slice(0,-1).join('/')!==x.next.split('/').slice(0,-1).join('/'))||new Set(plan.map(x=>x.old)).size!==plan.length||new Set(plan.map(x=>x.next)).size!==plan.length||paths.some(p=>!plan.some(x=>x.old===p)))throw Error('Invalid or stale migration journal');
async function inspect(path){const b=container.getBlobClient(path);const p=await b.getProperties();if(p.contentType!=='image/webp'||!p.etag||!p.contentLength||p.contentLength>10485760)throw Error('Invalid WebP '+path);const bytes=await b.downloadToBuffer(0,p.contentLength,{conditions:{ifMatch:p.etag}});if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP signature '+path);return {b,p,bytes};}
for(const x of plan){const old=container.getBlobClient(x.old);if(await old.exists()){const a=await inspect(x.old);if(await container.getBlobClient(x.next).exists()&&hash((await inspect(x.next)).bytes)!==hash(a.bytes))throw Error('Destination mismatch '+x.next);}else{if(refs(initial,x.old)||!refs(initial,x.next))throw Error('Missing source '+x.old);await inspect(x.next);}console.log(x.old,'=>',x.next);}
if(!apply){console.log('DRY RUN: no writes. Candidates:',plan.length);process.exit(0);}
if(!existsSync(journal))writeFileSync(journal,JSON.stringify(plan,null,2),{flag:'wx',mode:0o600});
for(const x of plan){if(!await container.getBlobClient(x.old).exists())continue;const a=await inspect(x.old);const b=container.getBlockBlobClient(x.next);if(!await b.exists())await b.uploadData(a.bytes,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'image/webp',blobCacheControl:a.p.cacheControl}});if(hash((await inspect(x.next)).bytes)!==hash(a.bytes))throw Error('Copy mismatch '+x.next);}
for(const r of await rows()){const data={...r};for(const k of keys)data[k]=plan.find(x=>x.old===r[k])?.next??r[k];if(keys.every(k=>data[k]===r[k]))continue;await read(db.rpc('admin_mutate_home_slide',{p_actor:actor,p_id:r.id,p_version:r.updated_at,p_operation:'save',p_data:data}));console.log('PASS DB',r.id);}
for(const x of plan){const current=await rows();if(refs(current,x.old)||!refs(current,x.next))throw Error('Reference check failed '+x.old);if(!await container.getBlobClient(x.old).exists())continue;const a=await inspect(x.old);if(hash((await inspect(x.next)).bytes)!==hash(a.bytes))throw Error('Copy mismatch '+x.next);await a.b.deleteIfExists({conditions:{ifMatch:a.p.etag}});if(await a.b.exists())throw Error('Delete verification failed '+x.old);console.log('PASS deleted',x.old);}
console.log('PASS UUID migration; journal retained:',journal);
