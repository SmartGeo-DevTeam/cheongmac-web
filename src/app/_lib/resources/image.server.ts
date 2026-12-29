import 'server-only';
import sharp from 'sharp';
import { getAssetContainer } from '@/app/_lib/azure/client.server';

const types: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
export function imagePath(parts: string[]): string | null {
  if (parts.length < 2 || parts.length > 8 || parts.some(p => !/^[a-z0-9][a-z0-9_-]*$/i.test(p) && !/^[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp|gif)$/i.test(p))) return null;
  const path = parts.join('/');
  return path.length <= 512 && types[parts[parts.length - 1].split('.').pop()!.toLowerCase()] ? path : null;
}
export function resourceError(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
export async function serveImage(path: string, head: boolean, ifNoneMatch: string | null = null) {
  if (imagePath(path.split('/')) !== path) return resourceError(404);
  try {
    const blob = getAssetContainer().getBlobClient(path);
    const props = await blob.getProperties();
    const type = types[path.split('.').pop()!.toLowerCase()];
    if (props.contentType !== type || !props.contentLength || props.contentLength > (type === 'image/gif' ? 100 : 10) * 1024 * 1024 || !props.etag) return resourceError(404);
    const headers = { 'Content-Type': type, 'Content-Length': String(props.contentLength), 'Cache-Control': 'private, no-cache, must-revalidate', 'ETag': props.etag, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" };
    // Callers must check publication/authorization before reaching this point.
    const normalize = (tag: string) => tag.trim().replace(/^W\//, '');
    if (ifNoneMatch && ifNoneMatch.split(',').some(tag => tag.trim() === '*' || normalize(tag) === normalize(props.etag!))) {
      return new Response(null, { status: 304, headers: {
        'Cache-Control': headers['Cache-Control'], 'ETag': props.etag,
        'X-Content-Type-Options': 'nosniff',
      } });
    }
    if (head) return new Response(null, { headers });
    const bytes = await blob.downloadToBuffer(0, props.contentLength, { conditions: { ifMatch: props.etag } });
    const valid = type === 'image/gif' ? ['GIF87a','GIF89a'].includes(bytes.toString('ascii',0,6)) : type === 'image/png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : type === 'image/jpeg' ? bytes.subarray(0,3).equals(Buffer.from([255,216,255])) : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP';
    if (!valid || bytes.length !== props.contentLength) return resourceError(404);
    return new Response(new Uint8Array(bytes), { headers });
  } catch (error) {
    return resourceError((error as { statusCode?: number })?.statusCode === 404 ? 404 : 503);
  }
}

/** Return a standalone GIF containing only the first complete image. */
function firstFrame(b:Buffer):Buffer|null {
 if(b.length<13)return null;
 if(!['GIF87a','GIF89a'].includes(b.toString('ascii',0,6)))throw new Error('Invalid GIF');
 let i=13+((b[10]&128)?3*(2**((b[10]&7)+1)):0);
 while(i<b.length){const marker=b[i++];
  if(marker===0x21){if(i>=b.length)return null;i++;}
  else if(marker===0x2c){if(i+9>b.length)return null;const flags=b[i+8];i+=9+((flags&128)?3*(2**((flags&7)+1)):0);if(i>=b.length)return null;i++;}
  else throw new Error('Invalid GIF block');
  while(true){if(i>=b.length)return null;const size=b[i++];if(!size)break;i+=size;if(i>b.length)return null;}
  if(marker===0x2c)return Buffer.concat([b.subarray(0,i),Buffer.from([0x3b])]);
 }
 return null;
}
export async function makeGifPreview(bytes:Buffer){return sharp(bytes,{page:0,pages:1,limitInputPixels:40000000}).resize(120,120,{fit:'inside',withoutEnlargement:true}).webp({quality:70}).toBuffer();}
export function gifPreviewPath(path:string){return path.replace(/^doctors\/motion\//,'doctors/motion-preview/').replace(/\.gif$/,'.webp');}
const pending=new Map<string,Promise<Buffer>>();
export async function serveGifPreview(path:string, head:boolean, ifNoneMatch:string|null) {
 try {
  const container=getAssetContainer(), cached=container.getBlockBlobClient(gifPreviewPath(path));
  const etag='"preview-v2-'+path.split('/').pop()+'"';
  const headers={'Content-Type':'image/webp','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};
  if(ifNoneMatch===etag)return new Response(null,{status:304,headers});
  if(head)return new Response(null,{headers});
  let job=pending.get(path);
  if(!job){job=(async()=>{
   try{return await cached.downloadToBuffer();}catch(e){if((e as {statusCode?:number}).statusCode!==404)throw e;}
   const blob=container.getBlobClient(path),props=await blob.getProperties();
   if(props.contentType!=='image/gif'||!props.contentLength||props.contentLength>100*1024*1024||!props.etag)throw new Error('Invalid GIF');
   let size=Math.min(256*1024,props.contentLength), frame:Buffer|null=null;
   while(true){const bytes=await blob.downloadToBuffer(0,size,{conditions:{ifMatch:props.etag}});frame=firstFrame(bytes);if(frame||size===props.contentLength)break;size=Math.min(size*2,props.contentLength);}
   if(!frame)throw new Error('Missing frame');
   const preview=await makeGifPreview(frame);
   try{await cached.uploadData(preview,{blobHTTPHeaders:{blobContentType:'image/webp'},conditions:{ifNoneMatch:'*'}});}catch(e){if(![409,412].includes((e as {statusCode?:number}).statusCode??0))throw e;}
   return preview;
  })();pending.set(path,job);}
  try{return new Response(new Uint8Array(await job),{headers});}finally{if(pending.get(path)===job)pending.delete(path);}
 }catch{return resourceError(503);}
}
