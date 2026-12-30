'use server';
import {videoId} from '@/app/_lib/admin/common/patient-reviews/model';
import { cleanupPresentation } from './presentation.server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
export async function saveDoctorLookup(
  form: FormData,
): Promise<{
  ok: boolean;
  message?: string;
  place?: import('@/app/_types/admin/doctor-lookup').DoctorLookup;
}> {
  const access = await checkAdminAccess();
  if (!access.ok) return { ok: false, message: '권한이 없습니다.' };
  const get = (key: string) => String(form.get(key) ?? '').trim();
  const kind = get('kind'),
    id = get('id'),
    version = get('updated_at'),
    name = get('name');
  if (
    !/^#[0-9a-f]{6}$/i.test(get('color')) ||
    !['position', 'qualification', 'activity_type', 'activity_place'].includes(kind) ||
    !name ||
    name.length > (kind === 'activity_place' ? 2000 : 120) ||
    !!id !== !!version ||
    (id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
  )
    return { ok: false, message: '입력값을 확인해 주세요.' };
  try {
    const { data, error } = await createMemberClient().rpc('admin_save_doctor_lookup_v3', {
      p_actor: access.admin.id,
      p_kind: kind,
      p_id: id || null,
      p_version: version || null,
      p_name: name,
      p_color: get('color'),
    });
    if (error)
      return {
        ok: false,
        message:
          error.code === '23505'
            ? '이미 등록된 명칭입니다.'
            : error.code === '40001'
              ? '다른 변경 사항이 있습니다. 목록을 새로고침해 주세요.'
              : '저장하지 못했습니다.',
      };
    revalidatePath('/admin/common/activities');
    revalidatePath('/admin/common/doctors');
    revalidatePath('/admin/audit-logs');
    return kind === 'activity_place' || kind === 'qualification' ? { ok: true, place: data } : { ok: true };
  } catch {
    return { ok: false, message: '저장 결과를 확인하지 못했습니다. 목록을 새로고침해 주세요.' };
  }
}

const uuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function refreshDoctors() {
  revalidatePath('/about/doctors/[slug]','page');
  revalidatePath('/admin/common/activities');
  revalidatePath('/admin/common/doctors');
  revalidatePath('/admin/audit-logs');
}
function doctorError(code: string) {
  return code === '40001'
    ? '다른 변경 사항이 있습니다. 새로고침해 주세요.'
    : code === '23505'
      ? '이미 등록된 Slug입니다.'
      : code === '22023'
        ? '입력값 또는 공개 조건을 확인해 주세요.'
        : '저장하지 못했습니다.';
}
export async function saveDoctor(form: FormData): Promise<{ ok: boolean; message?: string }> {
  const access = await checkAdminAccess();
  if (!access.ok) return { ok: false, message: '권한이 없습니다.' };
  const get = (k: string) => String(form.get(k) ?? '').trim();
  const id = get('id'),
    version = get('updated_at'),
    name = get('name'),
    english = get('english_name'),
    slug = get('slug'),
    position = get('position_id'),
    intro = get('introduction'),
    description = get('description'),
    status = get('status');
  if (
    !name ||
    name.length > 120 ||
    english.length > 120 ||
    slug.length > 120 ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    intro.length > 2000 ||
    description.length > 20000 ||
    !!id !== !!version ||
    (id && !uuid(id)) ||
    (position && !uuid(position)) ||
    !['draft', 'active', 'retired'].includes(status) ||
    (!id && status !== 'draft')
  )
    return { ok: false, message: '입력값을 확인해 주세요.' };
  const videos = [0,1,2,3].map(i=>get('video_'+i)).map(link=>link?videoId(link):'');
  if(videos.includes(null))return {ok:false,message:'유튜브 영상 주소를 확인해 주세요.'};
  try {
    const { error } = await createMemberClient().rpc('admin_save_doctor_media', {
      p_videos:form.has('video_0')?videos:null,
      p_actor: access.admin.id,
      p_id: id || null,
      p_version: version || null,
      p_name: name,
      p_english_name: english,
      p_slug: slug,
      p_position_id: position || null,
      p_introduction: intro,
      p_description: description,
      p_status: status,
      p_relations: form.has('relations') ? JSON.parse(String(form.get('relations'))) : null,
    });
    if (error) return { ok: false, message: doctorError(error.code) };
    refreshDoctors();
    return { ok: true };
  } catch {
    return { ok: false, message: '저장 결과를 확인하지 못했습니다. 새로고침해 주세요.' };
  }
}
export async function moveDoctor(
  id: string,
  version: string,
  neighbor: string,
  neighborVersion: string,
  direction: number,
): Promise<{ ok: boolean; message?: string }> {
  const access = await checkAdminAccess();
  if (!access.ok) return { ok: false, message: '권한이 없습니다.' };
  if (!uuid(id) || !uuid(neighbor) || !version || !neighborVersion || ![-1, 1].includes(direction))
    return { ok: false, message: '잘못된 순서 요청입니다.' };
  try {
    const { error } = await createMemberClient().rpc('admin_move_doctor', {
      p_actor: access.admin.id,
      p_id: id,
      p_version: version,
      p_neighbor: neighbor,
      p_neighbor_version: neighborVersion,
      p_direction: direction,
    });
    if (error) return { ok: false, message: doctorError(error.code) };
    refreshDoctors();
    return { ok: true };
  } catch {
    return { ok: false, message: '변경 결과를 확인하지 못했습니다.' };
  }
}

export async function loadDoctorRelations(
  id: string,
  version: string,
): Promise<
  | {
      ok: true;
      relations: import('@/app/_types/admin/doctor-relations').Relations;
      careerItems: import('@/app/_types/admin/doctor-relations').CareerItem[];
    }
  | { ok: false; message: string }
> {
  const access = await checkAdminAccess();
  if (!access.ok || !uuid(id)) return { ok: false, message: '조회 권한이 없습니다.' };
  const client = createMemberClient();
  try {
    const check = async () => {
      const { data, error } = await client.from('doctors').select('updated_at,status').eq('id', id).single();
      if (error || data.status === 'retired' || data.updated_at !== version) throw new Error('conflict');
    };
    await check();
    const careerItems: import('@/app/_types/admin/doctor-relations').CareerItem[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await client
        .from('career_items')
        .select('id,content')
        .order('id')
        .range(offset, offset + 499);
      if (result.error) throw new Error('career items');
      careerItems.push(...(result.data as typeof careerItems));
      if (result.data.length < 500) break;
    }
    const presentations: string[] = [];
    for (let i = 0; ; i += 100) {
      const { data, error } = await client
        .from('doctor_presentation_links')
        .select('presentation_id')
        .eq('doctor_id', id)
        .order('presentation_id')
        .range(i, i + 99);
      if (error) throw new Error('read');
      presentations.push(...data.map((p) => p.presentation_id));
      if (data.length < 100) break;
    }
    const [s, q, c] = await Promise.all([
      client
        .from('doctor_specialties')
        .select('specialty_id')
        .eq('doctor_id', id)
        .order('sort_order')
        .limit(201),
      client
        .from('doctor_qualifications')
        .select('qualification_id')
        .eq('doctor_id', id)
        .order('sort_order')
        .limit(201),
      client
        .from('doctor_careers')
        .select('id,content,period,is_featured')
        .eq('doctor_id', id)
        .order('sort_order')
        .limit(201),
    ]);
    if (s.error || q.error || c.error || [s.data, q.data, c.data].some((x) => !x || x.length > 200))
      throw new Error('read');
    await check();
    return {
      ok: true,
      careerItems,
      relations: {
        presentations,
        specialties: s.data.map((x) => x.specialty_id),
        qualifications: q.data.map((x) => x.qualification_id),
        careers: c.data as import('@/app/_types/admin/doctor-relations').Career[],
      },
    };
  } catch {
    return { ok: false, message: '관계 정보를 조회하지 못했습니다. 새로고침해 주세요.' };
  }
}
export async function saveDoctorRelations(
  id: string,
  version: string,
  relations: import('@/app/_types/admin/doctor-relations').Relations,
): Promise<{ ok: boolean; message?: string }> {
  const access = await checkAdminAccess();
  if (!access.ok) return { ok: false, message: '권한이 없습니다.' };
  if (
    !uuid(id) ||
    !version ||
    !relations ||
    ![relations.specialties, relations.qualifications, relations.careers].every(
      (x) => Array.isArray(x) && x.length <= 200,
    ) ||
    ![...relations.specialties, ...relations.qualifications].every((x) => typeof x === 'string' && uuid(x)) ||
    !relations.careers.every(
      (c) =>
        c &&
        (c.id === null || (typeof c.id === 'string' && uuid(c.id))) &&
        typeof c.content === 'string' &&
        c.content.trim().length > 0 &&
        c.content.length <= 2000 &&
        (c.period === null || (typeof c.period === 'string' && c.period.length <= 200)) &&
        typeof c.is_featured === 'boolean',
    )
  )
    return { ok: false, message: '입력값을 확인해 주세요.' };
  try {
    const { error } = await createMemberClient().rpc('admin_save_doctor_relations', {
      p_actor: access.admin.id,
      p_id: id,
      p_version: version,
      p_specialties: relations.specialties,
      p_qualifications: relations.qualifications,
      p_careers: relations.careers,
    });
    if (error) return { ok: false, message: doctorError(error.code) };
    refreshDoctors();
    return { ok: true };
  } catch {
    return { ok: false, message: '저장 결과를 확인하지 못했습니다.' };
  }
}

export async function deleteCommon(
  kind: 'position' | 'qualification' | 'career' | 'presentation' | 'activity_type' | 'activity_place',
  id: string,
  version: string,
) {
  const access = await checkAdminAccess();
  if (
    !access.ok ||
    !uuid(id) ||
    !version ||
    !['position', 'qualification', 'career', 'presentation', 'activity_type', 'activity_place'].includes(kind)
  )
    return { ok: false, message: '삭제 요청을 확인해 주세요.' };
  const client = createMemberClient();
  const { data, error } =
    kind === 'presentation'
      ? await client.rpc('admin_write_presentation', {
          p_actor: access.admin.id,
          p_id: id,
          p_version: version,
          p_delete: true,
          p_doctors: [],
          p_data: {},
        })
      : await client.rpc('admin_delete_doctor_common', {
          p_actor: access.admin.id,
          p_kind: kind,
          p_id: id,
          p_version: version,
        });
  if (error)
    return {
      ok: false,
      message: ['23503', '23001'].includes(error.code)
        ? kind.startsWith('activity_')
          ? '연결된 활동 이력이 있어 삭제할 수 없습니다.'
          : '연결된 의료진이 있어 삭제할 수 없습니다.'
        : error.code === '40001'
          ? doctorError(error.code)
          : '삭제하지 못했습니다.',
    };
  if (kind === 'presentation' && data?.previous) await cleanupPresentation(data.previous);
  refreshDoctors();
  return { ok: true };
}
