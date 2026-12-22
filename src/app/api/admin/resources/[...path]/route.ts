import { imagePath, resourceError, serveImage } from '@/app/_lib/resources/image.server';
import { isRegisteredImage } from '@/app/_lib/resources/publication.server';
import { authorizeAdminApi } from '@/app/_lib/auth/admin-authorization.server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ path: string[] }> };
async function handle(request: Request, context: Context, head: boolean) {
  try {
    const access = await authorizeAdminApi();
    if (access.response) return access.response;
    const path = imagePath((await context.params).path);
    if (!path || !(await isRegisteredImage(path, false))) return resourceError(404);
    return await serveImage(path, head, request.headers.get('if-none-match'));
  } catch { return resourceError(503); }
}
export function GET(request: Request, context: Context) { return handle(request, context, false); }
export function HEAD(request: Request, context: Context) { return handle(request, context, true); }
