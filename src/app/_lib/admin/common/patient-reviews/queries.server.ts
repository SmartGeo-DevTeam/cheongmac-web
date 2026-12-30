import { listSpecialties } from '../specialties/queries.server';
import 'server-only';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { Review, ReviewRow } from './model';
export async function listReviews(): Promise<
  { rows: ReviewRow[]; message?: never } | { message: string; rows?: never }
> {
  await requireAdmin();
  const client = createMemberClient(),
    rows: ReviewRow[] = [];
  for (let i = 0; ; i += 100) {
    const { data, error } = await client
      .from('patient_reviews')
      .select(
        'id,kind,type_code,title,specialty_id,specialty:specialties!reviews_specialty_fk(name),review_date,display_name,created_at,updated_at,image_path,motion_path,is_published,is_demo,home_motion_order,before_path,after_path,patient_review_doctors(doctor_id)',
      )
      .order('review_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id')
      .range(i, i + 99)
      .overrideTypes<ReviewRow[], { merge: false }>();
    if (error) {
      console.error('[patient-reviews] list query failed', error.code);
      if (['PGRST205', '42P01', 'PGRST200', 'PGRST204', '42703'].includes(error.code))
        return {
          message:
            '후기 테이블 또는 의료진 연결 정보를 찾지 못했습니다. SQL 039~044 및 056 적용 상태와 Supabase 스키마를 확인해 주세요.',
        };
      if (error.code === '42501') return { message: '치료 후기 조회 권한을 확인해 주세요.' };
      return { message: '후기 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' };
    }
    rows.push(...data);
    if (data.length < 100) return { rows };
  }
}
export async function readReview(id: string): Promise<Review> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data, error } = await createMemberClient()
    .from('patient_reviews')
    .select('*,specialty:specialties!reviews_specialty_fk(name),patient_review_doctors(doctor_id),patient_review_terms(term_id,position),patient_review_diagnoses(specialty_id,position)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error('치료 후기 조회 실패');
  if (!data) notFound();
  return data as Review;
}

export async function listTerms() {
  await requireAdmin();
  const db = createMemberClient(),
    terms: import('./model').Term[] = [];
  for (let start = 0; ; start += 100) {
    const { data, error } = await db
      .from('review_terms')
      .select('id,kind,name,created_at,updated_at').eq('kind','treatment')
      .order('id')
      .range(start, start + 99);
    if (error)
      throw new Error('진단명과 치료 방법을 조회하지 못했습니다. SQL 040 적용과 조회 권한을 확인해 주세요.');
    terms.push(...data);
    if (data.length < 100) return terms.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  }
}

export async function reviewSpecialties(currentId?: string | null, diagnosisIds: string[] = []) {
  const rows = await listSpecialties();
  const choices: Record<string,string> = {};
  function visit(parent: string, depth: number) {
    if (depth > 2) return;
    for (const row of rows) {
      if (row.parent_id !== parent || !row.is_active || !row.is_published ||
          !/^\/(vascular|general)\//.test(row.href)) continue;
      choices[row.id] = row.name;
      visit(row.id, depth + 1);
    }
  }
  for (const row of rows) {
    if (!row.parent_id && ['vascular', 'general'].includes(row.code) && row.is_active && row.is_published)
      visit(row.id, 1);
  }
  if (currentId && !choices[currentId]) {
    const old = rows.find(row => row.id === currentId);
    if (!old) throw new Error('기존 진료분야를 확인할 수 없습니다.');
    choices[currentId] = old.name + ' (기존 연결 · 비활성)';
  }
  for (const id of diagnosisIds) {
    if (!choices[id]) { const row=rows.find(r=>r.id===id); if(row) choices[id]=row.name+' (기존 연결 · 비활성)'; }
  }
  choices.none = '기타';
  return choices;
}

export async function listReviewTypes():Promise<import('./model').ReviewType[]>{
 await requireAdmin();
 const {data,error}=await createMemberClient().from('review_types').select('*').order('created_at').order('code');
 if(error)throw Error('치료유형 조회 실패. SQL 056을 확인하세요.');
 return data;
}
