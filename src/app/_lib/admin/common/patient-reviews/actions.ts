'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
import { uploadManagedImage } from '@/app/_lib/images/upload.server';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { isRegisteredImage } from '@/app/_lib/resources/publication.server';
import { base, kinds, imageKeys, videoId, type ImageKey } from './model';

const uuid = /^[0-9a-f]{8}(-[a-f0-9]{4}){3}-[0-9a-f]{12}$/i;
const cleanup = (paths: string[]) =>
  cleanupUnreferencedImages(paths, (p) => isRegisteredImage(p, false), ['patient-reviews']);
import {parseBody} from '../parse-editor';
export async function saveReview(form: FormData): Promise<{ ok: boolean; message: string }> {
  const fail = (message: string) => ({ ok: false, message });
  const access = await checkAdminAccess();
  if (!access.ok) return fail('관리자 로그인을 확인해 주세요.');
  const get = (k: string) => String(form.get(k) ?? '').trim();
  const id = get('id'),
    version = get('updated_at'),
    kind = get('kind'),
    title = get('title'),
    specialty_id = get('specialty_id') || null,
    display_name = get('display_name'),
    review_date = get('review_date'),
    gender = get('gender');
  const docs = [...new Set(form.getAll('doctor').map(String))];
  if (!!id !== !!version || (id && !uuid.test(id)) || docs.length > 100 || docs.some((x) => !uuid.test(x)))
    return fail('연결 정보가 올바르지 않습니다.');
  if (
    !Object.hasOwn(kinds, kind) ||
    !form.has('specialty_id') ||
    (specialty_id !== null && !uuid.test(specialty_id)) ||
    !title ||
    title.length > 200 ||
    !/^\d{4}-\d\d-\d\d$/.test(review_date) ||
    !Number.isFinite(Date.parse(review_date)) ||
    new Date(review_date).toISOString().slice(0, 10) !== review_date
  )
    return fail('유형, 진료분야, 제목과 일자를 확인해 주세요.');
  if (
    (!display_name || /[\x00-\x1f\x7f]/.test(display_name)) ||
    display_name.length > 40
  )
    return fail('성함을 1~40자로 입력해 주세요.');
  if (
    !['', '남성', '여성'].includes(gender) ||
    (get('age') && (!/^\d{1,3}$/.test(get('age')) || Number(get('age')) > 120))
  )
    return fail('나이와 성별을 확인해 주세요.');
  if (Buffer.byteLength(get('body')) > 420 * 1024)
    return fail('본문이 420KB를 초과합니다. 본문 사진을 줄이거나 아래 이미지 항목으로 옮겨 주세요.');
  const body = parseBody(get('body'));
  if (!body)
    return fail('본문에 글을 입력해 주세요. 링크는 http(s), 본문 이미지는 PNG·JPG·WebP 파일만 지원합니다.');
  const youtube_id = kind === 'interviews' ? videoId(get('youtube')) : null;
  if (kind === 'interviews' && !youtube_id) return fail('YouTube 영상 주소를 확인해 주세요.');
  const keywords = Array.from(
    new Set(
      get('keywords')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  );
  if (
    keywords.length > 20 ||
    keywords.some((x) => x.length > 60) ||
    ['diagnosis', 'treatment', 'prior_treatment', 'summary', 'image_alt', 'quote', 'after_treatment'].some(
      (x) => get(x).length > 1000,
    )
  )
    return fail('키워드 또는 내용 길이를 확인해 주세요.');
  let totalBytes = 0;
  for (const key of imageKeys) {
    const file = form.get(key);
    if (!(file instanceof File) || !file.size) continue;
    totalBytes += file.size;
    if (file.size > 10 * 1024 * 1024 || totalBytes > 20 * 1024 * 1024)
      return fail('이미지는 장당 10MB, 한 번에 총 20MB까지 저장할 수 있습니다.');
  }
  const client = createMemberClient();
  const paths: Record<ImageKey, string | null> = {
    image_path: null,
    motion_path: null,
    before_path: null,
    after_path: null,
    diagnostic_before_path: null,
    diagnostic_after_path: null,
  };
  if (id) {
    const { data, error } = await client
      .from('patient_reviews')
      .select('image_path,motion_path,before_path,after_path,diagnostic_before_path,diagnostic_after_path,updated_at')
      .eq('id', id)
      .maybeSingle();
    if (error || !data || data.updated_at !== version)
      return fail('변경된 후기입니다. 새로고침 후 다시 확인해 주세요.');
    for (const key of imageKeys) paths[key] = data[key];
  }
  const previous = Object.values(paths).filter((x): x is string => !!x);
  const fresh: string[] = [];
  try {
    for (const key of imageKeys) {
      const file = form.get(key);
      if (file instanceof File && file.size) {
        if (key === 'motion_path' && !['image/gif','image/png'].includes(file.type)) throw Error('GIF or PNG required');
        paths[key] = (await uploadManagedImage('patient-reviews', file, key === 'motion_path' && file.type === 'image/gif' ? 'gif' : 'still')).path;
        fresh.push(paths[key]);
      }
    }
  } catch {
    await cleanup(fresh);
    return fail('이미지 파일 형식, 용량 또는 저장소를 확인해 주세요.');
  }
  const { error } = await client.rpc('admin_save_patient_review', {
    p_actor: access.admin.id,
    p_id: id || null,
    p_version: version || null,
    p_doctors: docs,
    p_data: {
      ...paths,
      diagnosis_ids: [...new Set(form.getAll('diagnosis_id').map(String))],
      is_published: true,
      term_ids: [...new Set(form.getAll('term').map(String))],
      kind,type_code:get('type_code')||kind,
      title,
      specialty_id,
      review_date,
      display_name,
      age: get('age') ? Number(get('age')) : null,
      gender: gender || null,
      body,
      keywords,
      youtube_id,
      quote: get('quote') || null,
      after_treatment: get('after_treatment') || null,
      diagnosis: get('diagnosis') || null,
      treatment: get('treatment') || null,
      prior_treatment: get('prior_treatment') || null,
      summary: get('summary') || null,
      image_alt: get('image_alt') || null,
    },
  });
  if (error) {
    if (/^22|^23|^40|^42/.test(error.code)) await cleanup(fresh);
    if (error.code === '23503' && error.message.includes('Invalid specialty'))
      return fail('선택한 진료분야가 비활성화되었거나 삭제되었습니다. 새로고침 후 다시 선택해 주세요.');
    return fail(
      error.code === '23503'
        ? '연결할 항목이 삭제되었습니다. 최신 목록을 확인해 주세요.'
        : error.code === '40001'
          ? '다른 사용자가 수정했습니다. 최신 정보를 확인해 주세요.'
          : '저장 결과를 확인할 수 없습니다. 목록을 확인해 주세요.',
    );
  }
  await cleanup(previous.filter((p) => !Object.values(paths).includes(p)));
  revalidatePath(base);
  revalidatePath('/');
  revalidatePath('/community/cases');
  revalidatePath('/admin/home/reviews');
  revalidatePath('/admin/audit-logs');
  return { ok: true, message: '저장했습니다.' };
}

export async function writeTerm(
  kind: import('./model').TermKind,
  raw: string,
  item?: import('./model').Term,
  remove = false,
): Promise<{ ok: true; term: import('./model').Term } | { ok: false; message: string }> {
  const access = await checkAdminAccess();
  if (!access.ok) return { ok: false, message: '관리자 로그인을 확인해 주세요.' };
  const name = raw.trim().replace(/\s+/g, ' ');
  if (
    kind !== 'treatment' ||
    (!remove && (!name || name.length > 120)) ||
    (remove && !item)
  )
    return { ok: false, message: '이름을 1~120자로 입력해 주세요.' };
  const { data, error } = await createMemberClient().rpc('admin_review_term', {
    p_actor: access.admin.id,
    p_kind: kind,
    p_name: name,
    p_id: item?.id ?? null,
    p_version: item?.updated_at ?? null,
    p_delete: remove,
  });
  if (error)
    return {
      ok: false,
      message:
        error.code === '23503'
          ? '후기에 연결된 항목은 삭제할 수 없습니다.'
          : error.code === '23505'
            ? '이미 등록된 이름입니다.'
            : error.code === '40001'
              ? '항목이 변경되었습니다. 새로고침해 주세요.'
              : '저장하지 못했습니다. 다시 시도해 주세요.',
    };
  revalidatePath(base);
  revalidatePath('/');
  revalidatePath('/community/cases');
  revalidatePath('/admin/home/reviews');
  revalidatePath('/admin/audit-logs');
  return { ok: true, term: data };
}

export async function saveReviewType(form:FormData){
 const access=await checkAdminAccess();
 if(!access.ok)return {ok:false,message:'권한이 없습니다.'};
 const get=(k:string)=>String(form.get(k)||'').trim();
 const {error}=await createMemberClient().rpc('admin_review_type',{p_actor:access.admin.id,p_code:get('code')||null,p_version:get('updated_at')||null,p_name:get('name'),p_color:get('color'),p_kind:get('kind'),p_delete:get('operation')==='delete'});
 if(error)return {ok:false,message:error.code==='23503'?'기본 유형이나 사용 중인 유형은 삭제할 수 없습니다.':error.code==='23505'?'이미 등록한 이름입니다.':'입력값과 최신 상태를 확인해 주세요.'};
 revalidatePath(base,'layout');revalidatePath('/admin/audit-logs');
 return {ok:true,message:'변경했습니다.'};
}
