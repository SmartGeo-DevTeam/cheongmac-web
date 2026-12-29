import sharp from 'sharp';
import { homePhotoPath } from '@/app/_lib/community/cases/reviews.server';
import { resourceError, serveImage } from '@/app/_lib/resources/image.server';

export async function GET(_: Request, {params}: {params: Promise<{id:string; phase:string}>}) {
  const {id,phase}=await params;
  if(!/^[0-9a-f-]{36}$/.test(id)||(phase!=='before'&&phase!=='after'))return resourceError(404);
  try {
    const path=await homePhotoPath(id,phase);
    if(!path||!/^patient-reviews\/[a-f0-9-]{36}\.webp$/.test(path))return resourceError(404);
    const response=await serveImage(path,false);
    if(!response.ok)return resourceError(404);
    const headers={'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
    if(phase==='before')return new Response(response.body,{headers});
    const tiny=await sharp(Buffer.from(await response.arrayBuffer()),{limitInputPixels:40000000})
      .resize(16,16,{fit:'inside'}).png().toBuffer();
    const blurred=await sharp(tiny).resize(640,640,{fit:'inside'}).blur(24).webp().toBuffer();
    return new Response(new Uint8Array(blurred),{headers});
  } catch {return resourceError(503);}
}
