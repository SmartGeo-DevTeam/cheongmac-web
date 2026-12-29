import 'server-only';
import { randomUUID } from 'node:crypto';
import { getAssetContainer } from './client.server';

import { optimizeImage, type ImageProfile } from '@/app/_lib/images/optimize.server';

function validPath(path: string) {
  if (!/^[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)) {
    throw new Error('Invalid asset path');
  }
  return path;
}

/** Internal storage primitive: callers must enforce authorization and publication. */
export async function uploadAsset(folder: string, file: File, profile: ImageProfile = 'default') {
  if (!/^[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*$/.test(folder)) throw new Error('Invalid asset folder');
  const { bytes, contentType, extension } = await optimizeImage(file, profile);
  const path = validPath(`${folder}/${randomUUID()}.${extension}`);
  await getAssetContainer().getBlockBlobClient(path).uploadData(bytes, { blobHTTPHeaders: { blobContentType: contentType }, conditions: { ifNoneMatch: '*' } });
  return path;
}

export function downloadAsset(path: string) {
  return getAssetContainer().getBlobClient(validPath(path)).download();
}

export function deleteAsset(path: string) {
  return getAssetContainer().getBlobClient(validPath(path)).deleteIfExists();
}

/** Only for reference-checked cleanup in explicitly owned image folders. */
export function deleteManagedImage(path: string, folders: readonly string[]) {
  const slash = path.lastIndexOf('/');
  if (!folders.includes(path.slice(0, slash)) || !/^[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp|gif)$/i.test(path.slice(slash+1))) throw new Error('Invalid managed image path');
  return getAssetContainer().getBlobClient(path).deleteIfExists();
}
