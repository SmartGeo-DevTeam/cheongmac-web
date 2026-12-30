import 'server-only';
import { gifPreviewPath } from '@/app/_lib/resources/image.server';
import { deleteManagedImage } from '@/app/_lib/azure/blob.server';

/** Call only after confirmed commit, or before any DB mutation for fresh uploads.
 * The reference checker must include every live reference (including inactive rows).
 * Writers must never attach an arbitrary existing path: retain their own versioned
 * path or upload a fresh unique path. Do not reuse retired paths.
 */
export async function cleanupUnreferencedImages(
  paths: readonly string[],
  isReferenced: (path: string) => Promise<boolean>,
  folders: readonly string[],
) {
  for (const path of new Set(paths)) {
    try {
      const slash=path.lastIndexOf('/');
      if (!folders.includes(path.slice(0,slash)) || !/^[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp|gif)$/i.test(path.slice(slash+1))) continue;
      if (await isReferenced(path)) continue;
      const files=[deleteManagedImage(path, folders)];
      if (/^doctors\/motion\/[0-9a-f-]{36}\.gif$/.test(path)) {
        files.push(deleteManagedImage(gifPreviewPath(path), ['doctors/motion-preview']));
      }
      await Promise.all(files);
    } catch (error) {
      console.warn('Managed image cleanup failed', path, error);
    }
  }
}
