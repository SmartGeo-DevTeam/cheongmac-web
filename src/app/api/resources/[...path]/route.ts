import { imagePath, resourceError, serveImage } from '@/app/_lib/resources/image.server';
import { signedIn } from '@/app/_lib/auth/member.server';
import { isPublishedReviewImage, isRegisteredImage } from '@/app/_lib/resources/publication.server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context, head: boolean) {
  try {
    const path = imagePath((await context.params).path);
    if (!path) return resourceError(404);
    if(path.startsWith('patient-reviews/')){
      if(!await signedIn() || !await isPublishedReviewImage(path))return resourceError(404);
    }else if(!await isRegisteredImage(path,true))return resourceError(404);
    const response=await serveImage(path,head,path.startsWith('patient-reviews/')?null:request.headers.get('if-none-match'));
    if(path.startsWith('patient-reviews/')) response.headers.set('Cache-Control','private, no-store');
    return response;
  } catch { return resourceError(503); }
}
export function GET(request: Request, context: Context) { return handle(request, context, false); }
export function HEAD(request: Request, context: Context) { return handle(request, context, true); }
