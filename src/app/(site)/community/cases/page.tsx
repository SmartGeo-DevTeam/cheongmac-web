import CasesOverview from '@/app/_ui/community/cases/cases-overview';

export const metadata={title:"치료 사례 | 청맥병원",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default function CommunityCasesPage(
  props: Parameters<typeof CasesOverview>[0],
) {
  return <CasesOverview {...props} />;
}
