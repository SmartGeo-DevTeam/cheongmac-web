import { Suspense } from 'react';
import PartnerList from '@/app/_ui/guide/partner/partner-list';
import PartnerStatus from '@/app/_ui/guide/partner/partner-status';
import PartnerVeteransBanner from '@/app/_ui/guide/partner/veterans-banner';

import {getPartners,partnerKinds} from '@/app/_lib/admin/common/organizations/queries.server';
export const dynamic='force-dynamic';
export default async function GuidePartnerPage() {
  const [partners,kinds]=await Promise.all([getPartners(),partnerKinds()]);
  return (
    <>
      {/* 신규: 협약기관 현황 / 기관 로고 */}
      <PartnerStatus partnerLogos={partners} />

      {/* 신규: 보훈병원 전문위탁병원 안내 배너 */}
      <PartnerVeteransBanner />

      {/* 신규: 협약기관 탭 / 검색 / 목록 / 페이지네이션 */}
      <Suspense fallback={null}>
        <PartnerList partnerItems={partners} tabs={kinds.map(k=>({id:k.code,label:k.name}))} />
      </Suspense>
    </>
  );
}
