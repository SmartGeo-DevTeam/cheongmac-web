"use client";
import { useEffect,useRef,useState } from 'react';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Label } from '@/app/_components/shadcn/label';
import { Attachment,AttachmentMedia,AttachmentContent,AttachmentTitle,AttachmentDescription } from '@/app/_components/shadcn/attachment';
import type { Doctor,DoctorAsset } from '@/app/_types/admin/doctor';
type Kind=DoctorAsset['asset_type'];
const kinds=['profile','motion'] as const;
function Field({kind,asset,disabled,onValid}:{kind:Kind;asset?:DoctorAsset;disabled:boolean;onValid:(kind:Kind,valid:boolean)=>void}){
 const input=useRef<HTMLInputElement>(null);
 const [file,setFile]=useState<File|null>(null),[removed,setRemoved]=useState(false),[url,setUrl]=useState('');
 const motion=kind==='motion',label=motion?'모션 GIF':'공통 프로필';
 const allowed=!!file&&file.size>0&&file.size<=(motion?100:10)*1048576&&(motion?file.type==='image/gif':['image/png','image/jpeg','image/webp'].includes(file.type));
 useEffect(()=>{if(!file){setUrl('');return;}const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u);},[file]);
 function clear(){setFile(null);setRemoved(false);onValid(kind,true);if(input.current){input.current.value='';input.current.dispatchEvent(new Event('change',{bubbles:true}));}}
 const src=file?(allowed?url:''):!removed&&asset?`/api/admin/resources/${asset.asset_path}${motion?'?preview=1':''}`:'';
 return <section className="grid gap-3"><Label htmlFor={`doctor-${kind}`}>{label}</Label><p className="text-sm text-cm-muted-foreground">{motion?'GIF 원본 유지 · 최대 100MiB':'PNG, JPEG, WebP · 최대 10MiB · WebP 최적화'}</p><Input ref={input} id={`doctor-${kind}`} name={`asset_${kind}`} type="file" accept={motion?'image/gif':'image/png,image/jpeg,image/webp'} disabled={disabled} onChange={e=>{const f=e.target.files?.[0]??null;setFile(f);setRemoved(false);onValid(kind,!f);}}/><input type="hidden" name={`remove_${kind}`} value={removed?'1':'0'}/>
 {(file||asset)&&<Attachment><AttachmentMedia>{src&&<img key={src} src={src} alt={label} className="size-full object-contain" onLoad={()=>{if(file)onValid(kind,allowed);}} onError={()=>{if(file)onValid(kind,false);}}/>}</AttachmentMedia><AttachmentContent><AttachmentTitle>{file?.name??asset?.asset_path.split('/').pop()}</AttachmentTitle><AttachmentDescription>{removed?'저장 시 삭제':file&&!allowed?'지원하지 않는 파일 또는 용량 초과':`${((file?.size??asset?.file_size??0)/1048576).toFixed(2)} MiB`}</AttachmentDescription></AttachmentContent></Attachment>}
 <div className="flex justify-end gap-2">{(file||removed)?<Button type="button" variant="outline" disabled={disabled} onClick={clear}>{removed?'삭제 취소':'변경 취소'}</Button>:asset?<Button type="button" variant="outline" disabled={disabled} onClick={()=>setRemoved(true)}>삭제</Button>:null}</div></section>;
}
export default function DoctorAssetFields({doctor,disabled,onValid}:{doctor:Doctor;disabled:boolean;onValid:(valid:boolean)=>void}){
 const validity=useRef<Record<Kind,boolean>>({profile:true,motion:true});
 return <div className="grid gap-6">{kinds.map(kind=><Field key={kind} kind={kind} asset={doctor.doctor_assets?.find(a=>a.asset_type===kind)} disabled={disabled} onValid={(k,v)=>{validity.current[k]=v;onValid(Object.values(validity.current).every(Boolean));}}/>)}</div>;
}
/** Existing API retains per-operation authorization, optimistic version and cleanup. */
export async function savePendingDoctorAssets(doctor:Doctor,form:FormData):Promise<string>{
 let version=doctor.updated_at;
 for(const kind of kinds){const value=form.get(`asset_${kind}`);const file=value instanceof File&&value.size>0?value:null;const remove=form.get(`remove_${kind}`)==='1';if(!file&&!remove)continue;
 const result=await new Promise<{status:number;body:{ok?:boolean;result?:{updated_at?:string}}}>((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open(file?'POST':'DELETE','/api/admin/doctors/assets');xhr.timeout=600000;if(file)xhr.setRequestHeader('Content-Type',file.type);xhr.setRequestHeader('x-doctor-id',doctor.id);xhr.setRequestHeader('x-doctor-version',version);xhr.setRequestHeader('x-asset-type',kind);xhr.onload=()=>{try{resolve({status:xhr.status,body:JSON.parse(xhr.responseText)});}catch{reject(new Error('response'));}};xhr.onerror=xhr.ontimeout=xhr.onabort=()=>reject(new Error('network'));xhr.send(file);});
 if(result.status!==200||!result.body.ok||!result.body.result?.updated_at)throw new Error('asset save');version=result.body.result.updated_at;
 }return version;
}
