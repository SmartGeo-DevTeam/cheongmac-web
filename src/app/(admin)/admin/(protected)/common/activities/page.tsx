import {
  listActivityLookups,
  listPresentations,
  listRelatedDoctors,
} from '@/app/_lib/admin/common/doctors/queries.server';
import ActivitySection from '@/app/_ui/admin/common/activities/section';
import PresentationTable from '@/app/_ui/admin/common/doctors/presentation-table';
import LookupTable from '@/app/_ui/admin/common/doctors/lookup-table';
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const [rows, directory, { types, places }] = await Promise.all([
    listPresentations(),
    listRelatedDoctors(),
    listActivityLookups(),
  ]);
  return (
    <ActivitySection
      initialTab={tab === 'types' || tab === 'places' ? tab : 'history'}
      history={<PresentationTable rows={rows} directory={directory} types={types} places={places} />}
      types={<LookupTable kind="activity_type" directory={directory} rows={types} activities={rows} />}
      places={<LookupTable kind="activity_place" rows={places} activities={rows} />}
    />
  );
}
