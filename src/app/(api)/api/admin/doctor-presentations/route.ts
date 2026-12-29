import { authorizeAdminApi } from '@/app/_lib/auth/admin-authorization.server';
import { adminOrigin } from '@/app/_lib/auth/admin-google.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { readImageBody, uploadManagedImage } from '@/app/_lib/images/upload.server';
import { IMAGE_UPLOAD_MAX_BYTES } from '@/app/_lib/images/optimize.server';
import { cleanupPresentation } from '@/app/_lib/admin/common/doctors/presentation.server';

import { revalidatePath } from 'next/cache';
export const runtime = 'nodejs';
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function fail(message: string, status = 400) {
  return Response.json({ message }, { status });
}
function date(v: string) {
  return (
    !v ||
    (/^\d{4}-\d{2}-\d{2}$/.test(v) &&
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v)
  );
}
export async function POST(request: Request) {
  try {
    const access = await authorizeAdminApi();
    if (access.response) return access.response;
    if (request.headers.get('origin') !== adminOrigin()) return fail('요청 출처 오류', 403);
    const type = request.headers.get('content-type') ?? '';
    if (!type.startsWith('multipart/form-data;')) return fail('잘못된 요청');
    let form: FormData;
    try {
      const body = await readImageBody(request, IMAGE_UPLOAD_MAX_BYTES + 256 * 1024);
      form = await new Response(body, { headers: { 'Content-Type': type } }).formData();
    } catch {
      return fail('전송 형식 또는 파일 크기를 확인해 주세요.');
    }
    const get = (key: string) => String(form.get(key) ?? '').trim();
    const id = get('id'),
      version = get('updated_at'),
      title = get('title'),
      typeId = get('activity_type_id'),
      placeId = get('activity_place_id'),
      start = get('start_date'),
      end = get('end_date');
    const doctors = form.getAll('doctor').map(String);
    if (
      !title ||
      title.length > 2000 ||
      !form.has('activity_type_id') ||
      !form.has('activity_place_id') ||
      get('subject').length > 10000 ||
      (placeId && !uuid.test(placeId)) ||
      (typeId && !uuid.test(typeId)) ||
      !date(start) ||
      !date(end) ||
      (end && (!start || end < start)) ||
      !!id !== !!version ||
      (id && (!uuid.test(id) || !Number.isFinite(Date.parse(version)))) ||
      !doctors.every((x) => uuid.test(x)) ||
      new Set(doctors).size !== doctors.length
    )
      return fail('제목, 날짜 또는 연결 정보를 확인해 주세요.');
    const client = createMemberClient();
    if (id) {
      const { data, error } = await client
        .from('doctor_presentations')
        .select('updated_at')
        .eq('id', id)
        .maybeSingle();
      if (error || data?.updated_at !== version) return fail('최신 정보를 다시 불러와 주세요.', 409);
    }
    const file = form.get('presentation_file');
    const fields: Record<string, string | null> = {
      title,
      activity_type_id: typeId || null,
      start_date: start || null,
      end_date: end || null,
      subject: get('subject') || null,
      activity_place_id: placeId || null,
    };
    if (file instanceof File && file.size) {
      try {
        fields.image_path = (await uploadManagedImage('doctors/presentations', file, 'still')).path;
      } catch {
        return fail('이미지 형식, 용량 또는 저장소를 확인해 주세요.', 422);
      }
    } else if (get('remove') === '1') fields.image_path = null;
    const { data, error } = await client.rpc('admin_write_presentation', {
      p_actor: access.admin.id,
      p_id: id || null,
      p_version: version || null,
      p_data: fields,
      p_doctors: doctors,
      p_delete: false,
    });
    if (error) {
      if (fields.image_path && ['23503', '23514', '22023', '40001', '42501'].includes(error.code))
        await cleanupPresentation(fields.image_path);
      return fail(
        error.code === '40001'
          ? '다른 변경 사항이 있습니다. 목록을 새로고침해 주세요.'
          : '저장 결과를 확인하지 못했습니다. 목록을 확인해 주세요.',
        409,
      );
    }
    if (data?.previous && data.previous !== data.current) await cleanupPresentation(data.previous);
    revalidatePath('/admin/common/activities');
    revalidatePath('/admin/common/doctors');
    revalidatePath('/admin/audit-logs');
    return Response.json({ ok: true });
  } catch {
    return fail('저장 결과를 확인하지 못했습니다. 목록을 확인해 주세요.', 503);
  }
}
