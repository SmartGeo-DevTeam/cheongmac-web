import {getDoctorReviews} from '@/app/_lib/community/cases/reviews.server';
import PageHeader from '@/app/_components/common/page-header';
import { notFound } from 'next/navigation';
import { getPublicDoctorBySlug, publicPresentations } from '@/app/_lib/clinic/doctors.server';
import DoctorDetailConsultation from '@/app/_ui/about/doctors/[slug]/consultation';
import DoctorDetailMedia from '@/app/_ui/about/doctors/[slug]/media';
import DoctorDetailPresentations from '@/app/_ui/about/doctors/[slug]/presentations';
import DoctorDetailProfile from '@/app/_ui/about/doctors/[slug]/profile';
import DoctorDetailPatientReviews from '@/app/_ui/about/doctors/[slug]/patient-reviews';

export default async function DoctorDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doctor = await getPublicDoctorBySlug(slug);

  if (!doctor) notFound();

  const [reviews,presentations]=await Promise.all([getDoctorReviews(doctor.id),publicPresentations(doctor.id)]);
  return (
    <>
      <PageHeader
        title="의료진 상세보기"
        desc="대한민국 혈관치료의 표준을 만들어가는 청맥 의료진을 소개합니다."
      />

      <DoctorDetailProfile doctor={doctor} />
      <DoctorDetailPatientReviews reviews={reviews} />
      <DoctorDetailMedia videos={doctor.youtubeIds} />
      <DoctorDetailConsultation doctorId={doctor.id} />
      <DoctorDetailPresentations presentations={presentations} />
    </>
  );
}
