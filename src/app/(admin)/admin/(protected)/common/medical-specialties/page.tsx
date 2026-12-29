import { listSpecialties } from '@/app/_lib/admin/common/specialties/queries.server';
import SpecialtyTable from '@/app/_ui/admin/common/specialties/data-table';
export default async function Page() {
  return <SpecialtyTable rows={await listSpecialties()} medicalOnly />;
}
