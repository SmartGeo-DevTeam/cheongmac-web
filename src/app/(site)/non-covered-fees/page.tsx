import Breadcrumb from '@/app/_components/common/breadcrumb';
import PageHeader from '@/app/_components/common/page-header';
import NonCoveredFeesContent from '@/app/_ui/non-covered-fees/content';

export default function NonCoveredFeesPage() {
  return (
    <>
      <Breadcrumb />

      <PageHeader title="비급여진료비" />

      <NonCoveredFeesContent />
    </>
  );
}
