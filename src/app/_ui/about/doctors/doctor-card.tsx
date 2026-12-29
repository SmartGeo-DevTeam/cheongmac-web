import { Heart } from 'lucide-react';
import DoctorProfileImage from '@/app/_components/clinic/doctor-profile-image';
import DoctorPendingButton from '@/app/_components/clinic/doctor-pending-button';
import Link from 'next/link';
import type { PublicDoctor } from '@/app/_types/clinic/public-doctor';

export default function DoctorCard({ doctor, eager }: { doctor: PublicDoctor; eager: boolean }) {
  const specialistTitle = doctor.qualifications.join(' · ');
  return (
    <li>
      <div
        className="relative grid grid-cols-[168px_1fr] gap-4
        xl:grid-cols-2 xl:gap-6"
      >
        <div
          className="relative aspect-[3.2/4] rounded-[14px] overflow-clip bg-[#F2F2F2]"
        >
          <DoctorProfileImage name={doctor.name} profilePath={doctor.profilePath}
            loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'}
            className="absolute inset-0 h-full w-full object-contain object-bottom" />
        </div>

        <div
          className="pt-2
          xl:pt-10 xl:space-y-2"
        >
          <div>
            <h3
              className="font-semibold text-[14px] text-[#C8AFA4]
              xl:text-[18px]"
            >
              {specialistTitle}
            </h3>
            <h2
              className="text-mo-heading-1
              xl:text-[26px]"
            >
              <strong
                className="text-mo-title-2
                xl:text-[32px]"
              >
                {doctor.name}
              </strong>{' '}
              {doctor.position}
            </h2>
          </div>

          <div
            className="mt-3 space-y-1
            xl:mt-6 xl:space-y-2"
          >
            <span
              className="font-semibold text-[14px] text-[#BBBBBB]
            xl:text-[16px]"
            >
              전문분야
            </span>
            <ul
              className="flex items-center flex-wrap gap-x-2 font-medium text-[14px]
              xl:text-[20px]"
            >
              {doctor.specialties.map((item, index) => (
                <li key={item.id} className="flex items-center gap-2">
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="w-px h-3 bg-[#D9D9D9]"
                    />
                  )}
                  {item.name}
                </li>
              ))}
            </ul>
          </div>

          <div
            className="hidden
            xl:mt-20 xl:grid xl:grid-cols-2 xl:gap-2"
          >
            <Link
              href={`/about/doctors/${encodeURIComponent(doctor.slug)}`}
              className="py-3 rounded-full bg-green-300 font-bold text-center text-[16px] text-white"
            >
              상세보기
            </Link>
            <DoctorPendingButton className="py-3 rounded-full bg-orange-500 font-bold text-center text-[16px] text-white">예약하기</DoctorPendingButton>
          </div>
        </div>

        <button
          className="absolute right-2 top-3
        xl:left-6 xl:top-6"
        >
          <Heart
            aria-hidden="true"
            className="size-5 text-[#B2AFAC]
          xl:size-7"
          />
        </button>
      </div>

      <div
        className="mt-3 grid grid-cols-2 rounded-lg overflow-clip text-white
        xl:hidden"
      >
        <Link
          href={`/about/doctors/${encodeURIComponent(doctor.slug)}`}
          className="py-3 bg-green-300 font-bold text-center text-[15px]"
        >
          상세보기
        </Link>
        <DoctorPendingButton className="py-3 bg-orange-500 font-bold text-center text-[15px]">예약하기</DoctorPendingButton>
      </div>
    </li>
  );
}
