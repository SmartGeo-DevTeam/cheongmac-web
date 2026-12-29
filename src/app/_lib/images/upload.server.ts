import 'server-only';
import sharp from 'sharp';
import {makeGifPreview,gifPreviewPath} from '@/app/_lib/resources/image.server';
import { randomUUID } from 'node:crypto';
import { getAssetContainer } from '@/app/_lib/azure/client.server';
import { optimizeImage, type ImageProfile } from './optimize.server';
export const GIF_MAX_BYTES = 100 * 1024 * 1024;
/** Shared storage helper. Authorization and DB reference management belong to callers. */
export async function uploadManagedImage(folder: string, file: File, mode: 'still' | 'gif', profile: ImageProfile = 'default') {
  if (!/^[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*$/.test(folder)) throw new Error('Invalid folder');
  let bytes: Buffer, width: number, height: number, mime: string, extension: string;
  if (mode === 'gif') {
    if (file.type !== 'image/gif' || file.size < 14 || file.size > GIF_MAX_BYTES) throw new Error('Invalid GIF size or type');
    bytes = Buffer.from(await file.arrayBuffer());
    if (!['GIF87a','GIF89a'].includes(bytes.toString('ascii',0,6)) || bytes[bytes.length-1] !== 0x3b) throw new Error('Invalid GIF signature');
    const meta = await sharp(bytes,{limitInputPixels:40_000_000,failOn:'warning'}).metadata();
    if (meta.format !== 'gif' || !meta.width || !meta.height || meta.width * meta.height > 40_000_000) throw new Error('Invalid GIF dimensions');
    width=meta.width; height=meta.pageHeight ?? meta.height; mime='image/gif'; extension='gif';
  } else {
    const result=await optimizeImage(file,profile);
    bytes=result.bytes; width=result.width; height=result.height; mime=result.contentType; extension=result.extension;
  }
  const path=`${folder}/${randomUUID()}.${extension}`;
  await getAssetContainer().getBlockBlobClient(path).uploadData(bytes,{blobHTTPHeaders:{blobContentType:mime},conditions:{ifNoneMatch:'*'}});
  if(mode==='gif'&&folder==='doctors/motion'){
    try{await getAssetContainer().getBlockBlobClient(gifPreviewPath(path)).uploadData(await makeGifPreview(bytes),{blobHTTPHeaders:{blobContentType:'image/webp'},conditions:{ifNoneMatch:'*'}});}catch(error){console.warn('GIF preview deferred',error);}
  }
  return {path,mime,size:bytes.length,width,height};
}
/** Read a raw request body with an enforced byte limit, including chunked requests. */
export async function readImageBody(request: Request, limit: number) {
  const length=request.headers.get('content-length');
  if (length!==null && (!/^\d+$/.test(length) || Number(length)>limit)) throw new Error('Body too large');
  if (!request.body) throw new Error('Missing body');
  const reader=request.body.getReader(); const chunks: Uint8Array[]=[]; let size=0;
  try { while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error('Body too large');}chunks.push(value);} }
  finally {reader.releaseLock();}
  if(!size)throw new Error('Empty body');
  return new File([Buffer.concat(chunks)],'upload',{type:request.headers.get('content-type')??''});
}
