import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {BlobServiceClient} from '@azure/storage-blob';
import {createClient} from '@supabase/supabase-js';
import sharp from 'sharp';
import {optimizeImage} from '../src/app/_lib/images/optimize.server.ts';
const mode=process.argv[2];
if(!['--dry-run','--apply'].includes(mode)) throw Error('Use --dry-run or --apply');
const sha=b=>createHash('sha256').update(b).digest('hex');
const must=(r,label)=>{if(r.error)throw Error(`${label}: ${r.error.code??'request failed'}`);return r.data;};
const env=process.env;
if(env.AZURE_STORAGE_CONTAINER!=='resources'||!env.AZURE_STORAGE_CONNECTION_STRING||!env.SUPABASE_SECRET_KEY?.startsWith('sb_secret_')||!env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('https://'))throw Error('Invalid environment');
const service=BlobServiceClient.fromConnectionString(env.AZURE_STORAGE_CONNECTION_STRING);
const source=service.getContainerClient('assets'), dest=service.getContainerClient('resources');
const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const mapping=JSON.parse(await readFile('docs/doctor-import-mapping.json','utf8')).doctors;
if(mapping.length!==6||new Set(mapping.map(d=>d.slug)).size!==6)throw Error('Invalid mapping');
// Actor UUID is selected by the operator in the privileged SQL Editor.
// The mutation RPC independently validates the actor; dry-run cannot verify its role.
const actor=process.argv[3];
if(process.argv.length!==4||!actor||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actor))throw Error('Supply the active super_admin UUID as the third argument');
const doctors=must(await db.from('doctors').select('id,slug,name,status,updated_at').in('slug',mapping.map(d=>d.slug)),'doctors');
if(doctors.length!==6)throw Error('Expected six doctors');
const plans=[];
for(const d of mapping){
 const doctor=doctors.find(x=>x.slug===d.slug);if(!doctor||doctor.name!==d.name||doctor.status!=='draft')throw Error(`Doctor mismatch: ${d.slug}`);
 for(const type of ['profile','motion']){
  let bytes,width,height,mime,original;
  if(type==='profile'){
   if(d.profile.source!==`public/doctors/${d.slug}-path.png`)throw Error('Unexpected profile path');
   original=await readFile(d.profile.source);if(sha(original)!==d.profile.sha256)throw Error(`Profile hash mismatch: ${d.slug}`);
   const result=await optimizeImage(new File([original],'profile.png',{type:'image/png'}));
   ({bytes,width,height,contentType:mime}=result);if(!(await sharp(bytes).metadata()).hasAlpha)throw Error('Alpha missing');
  }else{
   if(d.motion.source!==`/assets/doctors/${d.slug}-motion.gif`)throw Error('Unexpected GIF path');
   const blob=source.getBlobClient(`static/doctors/${d.slug}-motion.gif`);const p=await blob.getProperties();
   if(!p.contentLength||p.contentLength>100*1024*1024||p.contentLength<14)throw Error(`GIF size: ${d.slug}`);
   original=await blob.downloadToBuffer(0,p.contentLength,{conditions:{ifMatch:p.etag}});bytes=original;
   const meta=await sharp(bytes,{limitInputPixels:40_000_000,failOn:'warning'}).metadata();
   if(!['GIF87a','GIF89a'].includes(bytes.toString('ascii',0,6))||bytes.at(-1)!==0x3b||meta.format!=='gif'||!meta.width||!meta.height||meta.width*meta.height>40_000_000)throw Error(`Invalid GIF: ${d.slug}`);
   width=meta.width;height=meta.pageHeight??meta.height;mime='image/gif';
  }
  const hash=sha(bytes), h=sha(Buffer.from(`${doctor.id}:${type}:${hash}`));
  const uuid=`${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;
  const path=`doctors/${type}/${uuid}.${type==='profile'?'webp':'gif'}`;
  const plan={doctor,type,path,hash,width,height,mime,size:bytes.length,originalSize:original.length,bytes};plans.push(plan);
 }
}
async function check(p){
 const a=must(await db.from('doctor_assets').select('asset_path,mime_type,file_size,width,height').eq('doctor_id',p.doctor.id).eq('asset_type',p.type).maybeSingle(),'asset');
 if(a&&(a.asset_path!==p.path||a.mime_type!==p.mime||Number(a.file_size)!==p.size||a.width!==p.width||a.height!==p.height))throw Error(`Existing asset conflict: ${p.doctor.slug}/${p.type}`);
 const b=dest.getBlockBlobClient(p.path);const exists=await b.exists();
 if(exists){const props=await b.getProperties();if(props.contentLength!==p.size||props.contentType!==p.mime||sha(await b.downloadToBuffer(0,p.size,{conditions:{ifMatch:props.etag}}))!==p.hash)throw Error(`Blob conflict: ${p.path}`);}
 if(a&&!exists)throw Error(`Referenced blob missing: ${p.path}`);
 return {a,b,exists};
}
for(const p of plans){await check(p);console.log(`${p.doctor.slug} ${p.type}: ${p.originalSize} -> ${p.size} bytes; ${p.width}x${p.height}; ${p.hash}`);}
if(mode==='--dry-run'){console.log('PASS: 12 assets preflight; no writes');process.exit(0);}
for(const p of plans){
 const {a,b,exists}=await check(p);if(a){console.log(`SKIP ${p.path}`);continue;}
 const d=must(await db.from('doctors').select('status,updated_at').eq('id',p.doctor.id).single(),'doctor');if(d.status!=='draft')throw Error('Doctor no longer draft');
 // Recheck after reading version so concurrent changes are rejected by RPC.
 const latest=await check(p);if(latest.a)continue;
 if(!latest.exists)await b.uploadData(p.bytes,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:p.mime}});
 await check(p);
 must(await db.rpc('admin_save_doctor_asset',{p_actor:actor,p_id:p.doctor.id,p_version:d.updated_at,p_type:p.type,p_path:p.path,p_mime:p.mime,p_size:p.size,p_width:p.width,p_height:p.height}),'save asset');
 if(!(await check(p)).a)throw Error('Asset verification failed');console.log(`PASS ${p.path}`);
}
console.log('PASS: 12 assets registered and verified');
