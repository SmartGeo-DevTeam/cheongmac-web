import 'server-only';
import { getAssetContainer } from '@/app/_lib/azure/client.server';

const types: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
export function imagePath(parts: string[]): string | null {
  if (parts.length < 2 || parts.length > 8 || parts.some(p => !/^[a-z0-9][a-z0-9_-]*$/i.test(p) && !/^[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.test(p))) return null;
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
    if (props.contentType !== type || !props.contentLength || props.contentLength > 10 * 1024 * 1024 || !props.etag) return resourceError(404);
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
    const valid = type === 'image/png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : type === 'image/jpeg' ? bytes.subarray(0,3).equals(Buffer.from([255,216,255])) : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP';
    if (!valid || bytes.length !== props.contentLength) return resourceError(404);
    return new Response(new Uint8Array(bytes), { headers });
  } catch (error) {
    return resourceError((error as { statusCode?: number })?.statusCode === 404 ? 404 : 503);
  }
}
