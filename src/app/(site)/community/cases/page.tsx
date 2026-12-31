import {hospital} from '@/app/_lib/hospital/queries.server';
import CasesOverview from '@/app/_ui/community/cases/cases-overview';

export async function generateMetadata(){
  const h=await hospital();
  return {title:`치료 사례 | ${h.name}`,robots:{index:false,follow:false}};
}
export const dynamic="force-dynamic";
export default function CommunityCasesPage(
  props: Parameters<typeof CasesOverview>[0],
) {
  return <CasesOverview {...props} />;
}
