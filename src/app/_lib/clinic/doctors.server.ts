import 'server-only';
import { lookupName } from './presentations';
import { isDoctorAssetPath } from './doctor-asset-path';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { PublicDoctor } from '@/app/_types/clinic/public-doctor';

const selection =
  'id,youtube_ids,slug,name,english_name,introduction,description,doctor_positions(name),doctor_qualifications(sort_order,qualifications(name)),doctor_specialties(sort_order,specialties(id,name,href)),doctor_careers(id,content,period,is_featured,sort_order),doctor_assets(asset_type,asset_path)' as const;
const ordered = <T extends { sort_order: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.sort_order - b.sort_order);

/** Only active doctors; never expose administrative metadata or credentials. */
async function queryPublicDoctors(slug?: string): Promise<PublicDoctor[]> {
  const client = createMemberClient();
  const result: PublicDoctor[] = [];
  for (let offset = 0; ; offset += 100) {
    const query = client.from('doctors').select(selection).eq('status', 'active');
    if (slug !== undefined) query.eq('slug', slug);
    const { data, error } = await query
      .order('sort_order')
      .order('id')
      .range(offset, offset + 99);
    if (error || !data) throw new Error('Public doctor query failed');
    for (const row of data) {
      // PostgREST to-one relationships are objects at runtime; untyped clients may infer arrays.
      const one = <T>(value: T | T[] | null): T | null => (Array.isArray(value) ? (value[0] ?? null) : value);
      const asset = (kind: 'profile' | 'motion') => {
        const path = row.doctor_assets.find((a) => a.asset_type === kind)?.asset_path;
        return isDoctorAssetPath(path, kind) ? path : null;
      };
      result.push({
        id: row.id,
        youtubeIds: row.youtube_ids,
        slug: row.slug,
        name: row.name,
        englishName: row.english_name,
        position: one(row.doctor_positions)?.name ?? '',
        introduction: row.introduction,
        description: row.description,
        qualifications: ordered(row.doctor_qualifications).flatMap((r) => {
          const q = one(r.qualifications);
          return q ? [q.name] : [];
        }),
        specialties: ordered(row.doctor_specialties).flatMap((r) => {
          const s = one(r.specialties);
          return s ? [{ id: s.id, name: s.name, href: s.href }] : [];
        }),
        careers: ordered(row.doctor_careers).map((c) => ({
          id: c.id,
          content: c.content,
          period: c.period,
          isFeatured: c.is_featured,
        })),
        profilePath: asset('profile'),
        motionPath: asset('motion'),
      });
    }
    if (data.length < 100) return result;
  }
}

export async function getPublicDoctors(): Promise<PublicDoctor[]> {
  return queryPublicDoctors();
}

export async function getPublicDoctorBySlug(slug: string): Promise<PublicDoctor | undefined> {
  return (await queryPublicDoctors(slug))[0];
}

export async function publicPresentations(id: string) {
  const client = createMemberClient();
  const rows: import('@/app/_types/clinic/presentation').Presentation[] = [];
  for (let i = 0; ; i += 100) {
    const { data, error } = await client
      .from('doctor_presentations')
      .select(
        'id,title,start_date,end_date,doctor_activity_types(name),subject,doctor_activity_places(name),image_path,doctor_presentation_links!inner(doctor_id,doctors!inner(status))',
      )
      .eq('doctor_presentation_links.doctor_id', id)
      .eq('doctor_presentation_links.doctors.status', 'active')
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('id')
      .range(i, i + 99);
    if (error) throw new Error('활동 이력 조회 실패');
    for (const row of data) {
      const {
        id,
        title,
        start_date,
        end_date,
        doctor_activity_types,
        subject,
        doctor_activity_places,
        image_path,
      } = row;
      rows.push({
        id,
        title,
        start_date,
        end_date,
        category: lookupName(doctor_activity_types),
        subject,
        location: lookupName(doctor_activity_places),
        image_path,
      });
    }
    if (data.length < 100) return rows;
  }
}
