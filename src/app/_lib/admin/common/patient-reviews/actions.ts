'use server';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import { revalidatePath } from 'next/cache';
import { uploadManagedImage } from '@/app/_lib/images/upload.server';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { isRegisteredImage } from '@/app/_lib/resources/publication.server';
import { base, kinds, imageKeys, categories, videoId, type ImageKey } from './model';

const uuid = /^[0-9a-f]{8}(-[a-f0-9]{4}){3}-[0-9a-f]{12}$/i;
const cleanup = (paths: string[]) =>
  cleanupUnreferencedImages(paths, (p) => isRegisteredImage(p, false), ['patient-reviews']);
const containers = new Set([
  'paragraph',
  'heading',
  'quote',
  'list',
  'listitem',
  'link',
  'autolink',
  'table',
  'tablerow',
  'tablecell',
  'code',
  'layout-container',
  'layout-item',
  'card',
  'slot-container',
  'collapsible-container',
  'collapsible-title',
  'collapsible-content',
  'mark',
  'review',
]);
const leaves = new Set([
  'text',
  'hashtag',
  'emoji',
  'pullquote',
  'ruby',
  'mention',
  'specialText',
  'code-highlight',
  'linebreak',
  'tab',
  'horizontalrule',
  'equation',
  'image',
  'poll',
  'datetime',
]);
function safeStyle(style: unknown) {
  if (typeof style !== 'string' || style.length > 512) return false;
  return style
    .split(';')
    .every(
      (part) =>
        !part.trim() ||
        /^(?:(?:background-)?color:\s*(?:#[a-f\d]{3,8}|rgba?\([0-9., %]+\)|transparent)|font-size:\s*\d{1,3}(?:\.\d+)?px|font-family:\s*["']?[\w가-힣 -]+["']?)$/i.test(
          part.trim(),
        ),
    );
}
function parseBody(raw: string) {
  if (!raw || Buffer.byteLength(raw) > 420 * 1024) return null;
  try {
    const { root } = JSON.parse(raw, (key, value) => {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error();
      if ((key === 'style' || key === 'textStyle') && !safeStyle(value)) throw Error();
      if (key === 'url' && (typeof value !== 'string' || !/^https?:\/\/[^\s]+$/i.test(value))) throw Error();
      if (
        key === 'src' &&
        (typeof value !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[a-z\d+/]+=*$/i.test(value))
      )
        throw Error();
      return value;
    });
    let size = 0,
      content = false;
    function valid(n: any, depth: number): boolean {
      if (!n || depth > 24 || ++size > 5000 || n.version !== 1) return false;
      if (n.type === 'heading' && !/^h[1-6]$/.test(n.tag)) return false;
      if ((n.type === 'link' || n.type === 'autolink') && !n.url) return false;
      if (n.type === 'image' && !n.src) return false;
      if (n.$slots && !Object.values(n.$slots).every((slot) => valid(slot, depth + 1))) return false;
      if (depth > 0 && leaves.has(n.type)) {
        if (n.children !== undefined) return false;
        if (
          ['text', 'hashtag', 'emoji', 'mention', 'ruby', 'specialText', 'code-highlight'].includes(n.type)
        ) {
          if (typeof n.text !== 'string') return false;
          if (n.text.trim()) content = true;
        }
        return true;
      }
      return (
        (depth === 0 ? n.type === 'root' : containers.has(n.type)) &&
        Array.isArray(n.children) &&
        n.children.every((c: unknown) => valid(c, depth + 1))
      );
    }
    return valid(root, 0) && content ? { root } : null;
  } catch {
    return null;
  }
}
export async function saveReview(form: FormData): Promise<{ ok: boolean; message: string }> {
  const fail = (message: string) => ({ ok: false, message });
  const access = await checkAdminAccess();
  if (!access.ok) return fail('관리자 로그인을 확인해 주세요.');
  const get = (k: string) => String(form.get(k) ?? '').trim();
  const id = get('id'),
    version = get('updated_at'),
    kind = get('kind'),
    title = get('title'),
    category = get('category'),
    display_name = get('display_name'),
    review_date = get('review_date'),
    gender = get('gender');
  const docs = [...new Set(form.getAll('doctor').map(String))];
  if (!!id !== !!version || (id && !uuid.test(id)) || docs.length > 100 || docs.some((x) => !uuid.test(x)))
    return fail('연결 정보가 올바르지 않습니다.');
  if (
    !Object.hasOwn(kinds, kind) ||
    !categories.includes(category) ||
    !title ||
    title.length > 200 ||
    !/^\d{4}-\d\d-\d\d$/.test(review_date) ||
    !Number.isFinite(Date.parse(review_date)) ||
    new Date(review_date).toISOString().slice(0, 10) !== review_date
  )
    return fail('유형, 진료분야, 제목과 일자를 확인해 주세요.');
  if (
    (display_name !== '익명' && !/^[가-힣A-Za-z]?\*+[가-힣A-Za-z]?$/.test(display_name)) ||
    display_name.length > 40
  )
    return fail('성함은 익명 또는 김*숙처럼 가려서 입력해 주세요.');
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
    if (form.has('remove_' + key)) return fail('교체할 이미지의 기존 이미지 제거 체크를 해제해 주세요.');
  }
  const client = createMemberClient();
  const paths: Record<ImageKey, string | null> = {
    image_path: null,
    before_path: null,
    after_path: null,
    diagnostic_before_path: null,
    diagnostic_after_path: null,
  };
  if (id) {
    const { data, error } = await client
      .from('patient_reviews')
      .select('image_path,before_path,after_path,diagnostic_before_path,diagnostic_after_path,updated_at')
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
        paths[key] = (await uploadManagedImage('patient-reviews', file, 'still')).path;
        fresh.push(paths[key]);
      } else if (form.has('remove_' + key)) paths[key] = null;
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
      term_ids: [...new Set(form.getAll('term').map(String))],
      kind,
      title,
      category,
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
    !['diagnosis', 'treatment'].includes(kind) ||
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
  revalidatePath('/admin/audit-logs');
  return { ok: true, term: data };
}
