import 'server-only';
import { lookupName } from '@/app/_lib/clinic/presentations';
import type { Doctor } from '@/app/_types/admin/doctor';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { DoctorLookup } from '@/app/_types/admin/doctor-lookup';
export async function listDoctorLookups() {
  await requireAdmin();
  const client = createMemberClient();
  async function read(table: 'doctor_positions' | 'qualifications'): Promise<DoctorLookup[]> {
    const rows: DoctorLookup[] = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await client
        .from(table)
        .select('id,name,sort_order,created_at,updated_at,color')
        .order('sort_order')
        .order('id')
        .range(offset, offset + 99);
      if (error) throw new Error('의료진 공통 데이터를 불러오지 못했습니다.');
      rows.push(...data);
      if (data.length < 100) return rows;
    }
  }
  const [positions, qualifications] = await Promise.all([read('doctor_positions'), read('qualifications')]);
  return { positions, qualifications };
}

export async function listDoctors(): Promise<Doctor[]> {
  await requireAdmin();
  const client = createMemberClient();
  const rows: Doctor[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await client
      .from('doctors')
      .select(
        'id,youtube_ids,name,english_name,slug,position_id,introduction,description,status,sort_order,created_at,updated_at,doctor_qualifications(qualification_id,sort_order),doctor_assets(asset_type,asset_path,file_size)',
      )
      .neq('status', 'retired')
      .order('sort_order', { nullsFirst: false })
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + 99);
    if (error) throw new Error('의료진 목록을 불러오지 못했습니다.');
    rows.push(...(data as Doctor[]));
    if (data.length < 100) return rows;
  }
}

export async function listDoctorSpecialtyOptions(): Promise<
  import('@/app/_types/admin/doctor-relations').SpecialtyOption[]
> {
  await requireAdmin();
  const client = createMemberClient();
  const rows = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await client
      .from('specialties')
      .select('id,name,href')
      .order('name')
      .order('id')
      .range(offset, offset + 99);
    if (error) throw new Error('진료분야 조회 실패');
    rows.push(...data);
    if (data.length < 100) return rows;
  }
}

export async function listRelatedDoctors() {
  await requireAdmin();
  const rows: import('@/app/_types/clinic/presentation').RelatedDoctor[] = [];
  const client = createMemberClient();
  for (let i = 0; ; i += 100) {
    const { data, error } = await client
      .from('doctors')
      .select('id,name,status,position_id,doctor_qualifications(qualification_id)')
      .order('sort_order', { nullsFirst: false })
      .order('id')
      .range(i, i + 99);
    if (error) throw new Error('관련 의료진 조회 실패');
    for (const d of data)
      rows.push({
        id: d.id,
        name: d.name + (d.status === 'retired' ? ' (퇴사)' : ''),
        positionId: d.position_id,
        retired: d.status === 'retired',
        qualificationIds: d.doctor_qualifications.map((x) => x.qualification_id),
      });
    if (data.length < 100) return rows;
  }
}
export async function listPresentations() {
  await requireAdmin();
  const rows: import('@/app/_types/clinic/presentation').ManagedPresentation[] = [];
  const client = createMemberClient();
  for (let i = 0; ; i += 100) {
    const { data, error } = await client
      .from('doctor_presentations')
      .select(
        'id,title,start_date,end_date,activity_type_id,activity_place_id,doctor_activity_types(name),doctor_activity_places(name),subject,image_path,created_at,updated_at,doctor_presentation_links(doctor_id)',
      )
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('id')
      .range(i, i + 99);
    if (error) throw new Error('활동 이력 조회 실패');
    for (const { doctor_presentation_links, doctor_activity_types, doctor_activity_places, ...p } of data)
      rows.push({
        ...p,
        category: lookupName(doctor_activity_types),
        location: lookupName(doctor_activity_places),
        doctorIds: doctor_presentation_links.map((x) => x.doctor_id),
      });
    if (data.length < 100) return rows;
  }
}

export async function listActivityLookups() {
  await requireAdmin();
  const client = createMemberClient();
  async function read(table: 'doctor_activity_types' | 'doctor_activity_places') {
    const rows: DoctorLookup[] = [];
    for (let i = 0; ; i += 100) {
      const { data, error } = await client
        .from(table)
        .select('id,name,color,sort_order,created_at,updated_at')
        .order('sort_order')
        .order('id')
        .range(i, i + 99);
      if (error) throw new Error('활동 유형 또는 장소 조회 실패');
      rows.push(...data);
      if (data.length < 100) return rows;
    }
  }
  const [types, places] = await Promise.all([read('doctor_activity_types'), read('doctor_activity_places')]);
  const collator = new Intl.Collator('ko-KR', { numeric: true });
  return { types, places: places.sort((a, b) => collator.compare(a.name, b.name)) };
}
