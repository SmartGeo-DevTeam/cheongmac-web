import {hospital} from '@/app/_lib/hospital/queries.server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ConsultationDetail from '@/app/_ui/community/consultation/[id]/consultation-detail';
import {consultationDetail} from '@/app/_lib/community/consultation/queries.server';

export async function generateMetadata(){
  const h=await hospital();
  return {
  title: `의학상담 상세 | ${h.name}`,
};
}

export default async function ConsultationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const numberId = Number(id);
  if (!Number.isSafeInteger(numberId) || numberId < 1) notFound();
  const item = await consultationDetail(numberId);
  if (!item) notFound();

  // 상세에서 목록으로 돌아갈 때 필터/검색/페이지 상태를 복원합니다.
  const listHref =
    typeof from === 'string' &&
    (from === '/community/consultation' || from.startsWith('/community/consultation?'))
      ? from
      : '/community/consultation';

  return <ConsultationDetail item={item} listHref={listHref} />;
}
