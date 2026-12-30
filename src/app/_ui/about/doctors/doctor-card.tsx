import DoctorPendingButton from '@/app/_components/clinic/doctor-pending-button';
import DoctorProfileImage from '@/app/_components/clinic/doctor-profile-image';
import type { PublicDoctor } from '@/app/_types/clinic/public-doctor';
import DoctorFavorite from '@/app/_components/clinic/doctor-favorite';
import Link from 'next/link';

export default function DoctorCard({
  doctor,
  eager,
}: {
  doctor: PublicDoctor;
  eager: boolean;
}) {
  const specialistTitle = doctor.qualifications.join(' · ');
  return (
    <li className="relative">
      <Link href={`/about/doctors/${encodeURIComponent(doctor.slug)}`} aria-label={doctor.name+' 상세보기'} className="block rounded-[14px] focus-visible:outline-2">
      <div
        className="relative grid grid-cols-[168px_1fr] gap-4
        xl:grid-cols-2 xl:gap-6"
      >
        <div className="relative aspect-[3.2/4] rounded-[14px] overflow-clip bg-[#F2F2F2]">
          <DoctorProfileImage
            name={doctor.name}
            profilePath={doctor.profilePath}
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : 'auto'}
            className="absolute inset-0 h-full w-full object-contain object-bottom max-md:origin-[50%_18%] max-md:scale-150"
          />
        </div>

        <div
          className="pt-2
          xl:flex xl:flex-col xl:pt-0 xl:[contain:size] xl:pb-16"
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
            xl:mt-6 xl:min-h-0 xl:overflow-y-auto xl:space-y-2"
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

          
        </div>

        
      </div>
      </Link>
      <DoctorFavorite id={doctor.id} name={doctor.name} size="size-5 xl:size-7"
        className="absolute right-2 top-3 xl:left-6 xl:right-auto xl:top-6" />
      <div className="mt-3 grid grid-cols-2 overflow-clip rounded-lg text-center text-[15px] font-bold text-white xl:absolute xl:bottom-0 xl:right-0 xl:mt-0 xl:w-[calc(50%-0.75rem)] xl:gap-2 xl:rounded-none xl:text-[16px]">
        <Link href={`/about/doctors/${encodeURIComponent(doctor.slug)}`} className="bg-green-300 py-3 xl:rounded-full">상세보기</Link>
        <DoctorPendingButton className="cursor-pointer bg-orange-500 py-3 xl:rounded-full">예약하기</DoctorPendingButton>
      </div>

      
    </li>
  );
}
