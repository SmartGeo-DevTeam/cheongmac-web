import {hospital} from '@/app/_lib/hospital/queries.server';
import type { Metadata } from 'next';
import ConsultationWriteContent from '@/app/_ui/community/consultation/write/consultation-write-content';

export async function generateMetadata(){
  const h=await hospital();
  return {
  title: `의학상담 작성 | ${h.name}`,
  description: `${h.name} 의학상담 문의글 작성 화면입니다.`,
};
}

export default function ConsultationWritePage() {
  return <ConsultationWriteContent />;
}
