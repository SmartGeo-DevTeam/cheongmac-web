import { redirect } from 'next/navigation';
import { listCareerItems } from '@/app/_lib/admin/common/career-items/queries.server';
import {
  listPresentations,
  listRelatedDoctors,
  listDoctorLookups,
  listDoctors,
  listDoctorSpecialtyOptions,
} from '@/app/_lib/admin/common/doctors/queries.server';
import DoctorSection from '@/app/_ui/admin/common/doctors/section';
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  if (tab === 'presentation') redirect('/admin/common/activities');
  const [lookups, doctors, specialties, careers, presentations, directory] = await Promise.all([
    listDoctorLookups(),
    listDoctors(),
    listDoctorSpecialtyOptions(),
    listCareerItems(),
    listPresentations(),
    listRelatedDoctors(),
  ]);
  return (
    <DoctorSection
      directory={directory}
      presentations={presentations}
      {...lookups}
      doctors={doctors}
      specialties={specialties}
      careers={careers}
      initialTab={tab && ['position', 'qualification', 'career'].includes(tab) ? tab : 'doctors'}
    />
  );
}
