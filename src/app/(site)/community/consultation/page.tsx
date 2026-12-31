import {hospital} from '@/app/_lib/hospital/queries.server';
import type { Metadata } from 'next';
import ConsultationOverview from '@/app/_ui/community/consultation/consultation-overview';

export async function generateMetadata(){
  const h=await hospital();
  return {
  title: `의학상담 | ${h.name}`,
  description: `${h.name} 의학상담 게시글을 확인하세요.`,
};
}

export default function CommunityConsultationPage(
  props: Parameters<typeof ConsultationOverview>[0],
) {
  return <ConsultationOverview {...props} />;
}
