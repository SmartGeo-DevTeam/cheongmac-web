import 'server-only';
import { isDoctorAssetPath } from '@/app/_lib/clinic/doctor-asset-path';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { uploadManagedImage, readImageBody, GIF_MAX_BYTES } from '@/app/_lib/images/upload.server';
import { IMAGE_UPLOAD_MAX_BYTES } from '@/app/_lib/images/optimize.server';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { isRegisteredImage } from '@/app/_lib/resources/publication.server';
async function cleanupOld(path: unknown) {
  if (typeof path === 'string' && (isDoctorAssetPath(path, 'profile') || isDoctorAssetPath(path, 'motion'))) await cleanupUnreferencedImages([path], p => isRegisteredImage(p, false), ['doctors/profile','doctors/motion']);
}
export type DoctorAssetType = 'profile' | 'motion';
export async function saveDoctorUpload(request: Request, actor: string, id: string, version: string, type: DoctorAssetType) {
  const client = createMemberClient();
  const { data, error } = await client.from('doctors').select('id,status,updated_at').eq('id', id).maybeSingle();
  if (error) return { status: 503, body: { error: 'unavailable' } };
  if (!data || data.status === 'retired' || data.updated_at !== version) return { status: 409, body: { error: 'conflict' } };
  const limit = type === 'motion' ? GIF_MAX_BYTES : IMAGE_UPLOAD_MAX_BYTES;
  const mime = request.headers.get('content-type') ?? '';
  if (!(type === 'motion' ? mime === 'image/gif' : ['image/png','image/jpeg','image/webp'].includes(mime))) return { status: 415, body: { error: 'unsupported_type' } };
  let file: File;
  try { file = await readImageBody(request, limit); }
  catch (e) { return { status: e instanceof Error && e.message === 'Body too large' ? 413 : 400, body: { error: 'invalid_body' } }; }
  let uploaded: Awaited<ReturnType<typeof uploadManagedImage>>;
  try { uploaded = await uploadManagedImage(`doctors/${type}`, file, type === 'motion' ? 'gif' : 'still'); }
  catch { return { status: 422, body: { error: 'image_validation_or_storage_failed' } }; }
  // Retain new blobs on uncertain database outcomes.
  const result = await client.rpc('admin_save_doctor_asset', { p_actor: actor, p_id: id, p_version: version, p_type: type, p_path: uploaded.path, p_mime: uploaded.mime, p_size: uploaded.size, p_width: uploaded.width, p_height: uploaded.height });
  if (result.error) return { status: result.error.code === '40001' ? 409 : result.error.code === '42501' ? 403 : 503, body: { error: 'save_failed' } };
  await cleanupOld(result.data?.old_path);
  return { status: 200, body: { ok: true, result: result.data } };
}

export async function removeDoctorAsset(actor: string, id: string, version: string, type: DoctorAssetType) {
 const client = createMemberClient();
 const result = await client.rpc('admin_save_doctor_asset', { p_actor: actor, p_id: id, p_version: version, p_type: type, p_path: null, p_mime: null, p_size: null, p_width: null, p_height: null });
 if (result.error) return { status: result.error.code === '40001' ? 409 : result.error.code === '42501' ? 403 : 503, body: { error: 'save_failed' } };
 await cleanupOld(result.data?.old_path);
 return { status: 200, body: { ok: true, result: result.data } };
}
