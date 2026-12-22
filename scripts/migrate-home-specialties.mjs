import nextEnv from '@next/env';
import { createClient } from '@supabase/supabase-js';
import { BlobServiceClient } from '@azure/storage-blob';
import { createHash } from 'node:crypto';
import { optimizeImage } from '../src/app/_lib/images/optimize.server.ts';
nextEnv.loadEnvConfig(process.cwd());
const apply=process.argv.includes('--apply');
const e=process.env;
if(e.AZURE_STORAGE_CONTAINER!=='resources'||!e.AZURE_STORAGE_CONNECTION_STRING||!e.NEXT_PUBLIC_SUPABASE_URL||!e.SUPABASE_SECRET_KEY)throw Error('Expected resources environment');
const db=createClient(e.NEXT_PUBLIC_SUPABASE_URL,e.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
async function read(q){const {data,error}=await q;if(error)throw Error(error.message);return data;}
const email=e.MIGRATION_ADMIN_EMAIL?.trim().toLowerCase();if(!email)throw Error('Set MIGRATION_ADMIN_EMAIL');
let actor;for(let page=1;page<=1000;page++){const r=await read(db.auth.admin.listUsers({page,perPage:100}));actor=r.users.find(u=>u.email?.toLowerCase()===email)?.id;if(actor||r.users.length<100)break;}
if(!actor)throw Error('Operator not found');
const verified=await read(db.rpc('admin_list_members',{p_actor:actor,p_admins:true,p_page:1,p_focus:actor}));
if(!verified.rows?.some(r=>r.id===actor&&r.role==='super_admin'&&r.google===true))throw Error('Active Google super_admin required');
const service=BlobServiceClient.fromConnectionString(e.AZURE_STORAGE_CONNECTION_STRING),source=service.getContainerClient('assets'),dest=service.getContainerClient('resources');
if((await dest.getProperties()).blobPublicAccess)throw Error('resources must be private');
const mappings=[['leg-varicose-veins','/vascular/venous/varicose'],['arteriosclerosis','/vascular/arterial/occlusion'],['pelvic-varicose-veins','/vascular/venous/pelvic'],['varicocele','/vascular/venous/varicocele'],['rare-special-diseases','/vascular/special'],['dialysis-access','/vascular/dialysis'],['hyperbaric-oxygen-therapy','/vascular/hyperbaric']];
const rows=await read(db.from('specialties').select('id,name,href,parent_id,is_active,is_published,show_on_home,home_order,image_asset_path,updated_at'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const plans=[],report=[];let blocked=false;
for(const [i,[name,href]] of mappings.entries()){
 const matches=rows.filter(r=>r.href===href&&r.parent_id);if(matches.length!==1){report.push({href,status:'AMBIGUOUS/MISSING MENU'});blocked=true;continue;}
 const row=matches[0];if(row.image_asset_path||row.show_on_home||row.home_order!==null){report.push({href,status:'PRESERVE EXISTING'});continue;}
 const visible=row.is_active&&row.is_published;const order=visible?i+1:null;
 const src=source.getBlobClient(`static/images/home-specialty-${name}.png`);
 if(!await src.exists()){report.push({href,status:'SOURCE MISSING',visible});if(visible)blocked=true;continue;}
 if(visible&&rows.some(r=>r.id!==row.id&&r.show_on_home&&r.home_order===order)){report.push({href,status:'ORDER CONFLICT'});blocked=true;continue;}
 const p=await src.getProperties();if(!p.etag||!p.contentLength||p.contentLength>10485760)throw Error('Invalid source '+name);
 const bytes=await src.downloadToBuffer(0,p.contentLength,{conditions:{ifMatch:p.etag}});
 const optimized=await optimizeImage(new File([bytes],name+'.png',{type:'image/png'}),'specialtySquare');
 const h=hash(Buffer.concat([Buffer.from(row.id),optimized.bytes]));const uuid=`${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
 const path=`specialties/home/${uuid}.webp`;
 plans.push({row,visible,order,path,bytes:optimized.bytes});report.push({href,name:row.name,visible,order,original:bytes.length,webp:optimized.bytes.length,status:'READY'});
}
console.table(report);console.log('UNMAPPED: vascular-screening (no equivalent confirmed)');
if(blocked)throw Error('Preflight blocked; no writes');
if(!apply){console.log('DRY RUN: no writes. Review mappings and visibility before --apply.');process.exit(0);}
for(const p of plans){const blob=dest.getBlockBlobClient(p.path);if(!await blob.exists())await blob.uploadData(p.bytes,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'image/webp'}});const props=await blob.getProperties();if(props.contentType!=='image/webp'||props.contentLength!==p.bytes.length||hash(await blob.downloadToBuffer())!==hash(p.bytes))throw Error('Blob verification failed '+p.path);}
for(const p of plans){await read(db.rpc('admin_save_home_specialty',{p_actor:actor,p_id:p.row.id,p_version:p.row.updated_at,p_visible:p.visible,p_order:p.order,p_asset:p.path}));console.log('PASS DB',p.row.href);}
console.log('PASS migration; original assets unchanged. Verify admin previews before public cutover.');
