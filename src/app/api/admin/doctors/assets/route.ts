import { NextResponse } from 'next/server';
import { authorizeAdminApi } from '@/app/_lib/auth/admin-authorization.server';
import { adminOrigin } from '@/app/_lib/auth/admin-google.server';
import { saveDoctorUpload, removeDoctorAsset } from '@/app/_lib/admin/common/doctors/assets.server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function json(body: unknown, status: number) { return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } }); }
async function mutate(request: Request) {
  try {
    const access = await authorizeAdminApi();
    if (access.response) return access.response;
    if (request.headers.get('origin') !== adminOrigin()) return json({ error: 'forbidden_origin' }, 403);
    const id = request.headers.get('x-doctor-id') ?? '';
    const version = request.headers.get('x-doctor-version') ?? '';
    const type = request.headers.get('x-asset-type');
    if (!uuid.test(id) || version.length > 64 || !Number.isFinite(Date.parse(version)) || (type !== 'profile' && type !== 'motion')) return json({ error: 'invalid_request' }, 400);
    const result = request.method === 'DELETE' ? await removeDoctorAsset(access.admin.id, id, version, type) : await saveDoctorUpload(request, access.admin.id, id, version, type);
    return json(result.body, result.status);
  } catch { return json({ error: 'unavailable' }, 503); }
}

export const POST = mutate;
export const DELETE = mutate;
