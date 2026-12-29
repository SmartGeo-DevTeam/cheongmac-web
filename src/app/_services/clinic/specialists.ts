import 'server-only';
import { getPublicDoctors } from '@/app/_lib/clinic/doctors.server';
import type { ClinicSpecialistData } from '@/app/_types/clinic/specialists';
import { doctors as legacyDoctors } from '@/app/_data/about/doctors/doctors';

/** Preserve existing curated order; legacy IDs resolve to stable migrated slugs. */
export async function getClinicSpecialists(doctorIds: readonly string[]): Promise<ClinicSpecialistData[]> {
  const doctors = await getPublicDoctors();
  return doctorIds.flatMap(id => {
    const slug = legacyDoctors.find(item => item.id === id)?.slug;
    const doctor = doctors.find(item => item.slug === slug);
    return doctor ? [{ id: doctor.id, name: doctor.name, position: doctor.position,
      profilePath: doctor.profilePath, specialistTitle: doctor.qualifications.join(' · '),
      detailHref: `/about/doctors/${encodeURIComponent(doctor.slug)}` }] : [];
  });
}
