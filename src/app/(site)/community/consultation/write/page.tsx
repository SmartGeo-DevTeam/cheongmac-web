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

import {redirect} from 'next/navigation';
import {memberId} from '@/app/_lib/community/consultation/queries.server';
export default async function ConsultationWritePage() {
  if(!await memberId())redirect('/signin?callbackURL=%2Fcommunity%2Fconsultation%2Fwrite');
  return <ConsultationWriteContent />;
}
