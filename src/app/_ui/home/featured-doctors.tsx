'use client';

import DoctorPendingButton from '@/app/_components/clinic/doctor-pending-button';
import DoctorProfileImage from '@/app/_components/clinic/doctor-profile-image';
import type { PublicDoctor } from '@/app/_types/clinic/public-doctor';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { Swiper, SwiperSlide } from 'swiper/react';

import { jejuMyeongjo } from '@/app/_lib/config/fonts';
import FadeInUp from '@/app/_components/common/fade-in-up';
import HomeMainSectionHeading from '@/app/_ui/home/main-section-heading';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/effect-cards';

type Doctor = {
  id: string;
  managed: PublicDoctor;
  name: string;
  position: string;
  category: string;
  quote: string;
  histories: string[];
  detailHref: string;
};

export default function HomeFeaturedDoctors({ publicDoctors }: { publicDoctors: PublicDoctor[] }): React.ReactNode {
  const doctors = useMemo<Doctor[]>(() => publicDoctors.map(doctor => ({
    id: doctor.id, managed: doctor, name: doctor.name, position: doctor.position,
    category: doctor.qualifications.join(' · '), quote: doctor.introduction ?? '',
    histories: doctor.careers.filter(c => c.isFeatured).map(c => c.content),
    detailHref: `/about/doctors/${encodeURIComponent(doctor.slug)}`,
  })), [publicDoctors]);
  const swiperRef = useRef<SwiperType | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const safeActiveIndex =
    doctors.length === 0
      ? 0
      : Math.min(activeIndex, doctors.length - 1);

  const activeDoctor = doctors[safeActiveIndex] ?? doctors[0];

  const stackedDoctors = useMemo(() => {
    if (doctors.length <= 1) return [];

    return Array.from({ length: doctors.length - 1 }, (_, index) => {
      const nextIndex = (safeActiveIndex + index + 1) % doctors.length;

      return doctors[nextIndex];
    });
  }, [doctors, safeActiveIndex]);

  const canGoPrev = safeActiveIndex > 0;
  const canGoNext = safeActiveIndex < doctors.length - 1;

  const goToIndex = useCallback(
    (targetIndex: number): void => {
      if (doctors.length === 0) return;

      const nextIndex = Math.max(
        0,
        Math.min(targetIndex, doctors.length - 1),
      );

      setActiveIndex(nextIndex);
    },
    [doctors.length],
  );

  useEffect(() => {
    const swiper = swiperRef.current;

    if (!swiper) return;
    if (swiper.destroyed) return;
    if (swiper.activeIndex === safeActiveIndex) return;

    swiper.slideTo(safeActiveIndex);
  }, [safeActiveIndex]);

  useEffect(() => {
    if (doctors.length <= 1) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => {
        return prev >= doctors.length - 1 ? 0 : prev + 1;
      });
    }, 6000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [doctors.length, safeActiveIndex]);

  const handlePrev = (): void => {
    if (!canGoPrev) return;

    goToIndex(safeActiveIndex - 1);
  };

  const handleNext = (): void => {
    if (!canGoNext) return;

    goToIndex(safeActiveIndex + 1);
  };

  if (!activeDoctor) return null;

  return (
    <section className="py-20 bg-[#F6F2EF] xl:py-25">
      <FadeInUp>
        <div className="mx-auto max-w-7xl w-full">
          <HomeMainSectionHeading
            usePaddingHorizontal
            eyebrow="당신의 혈관을 지키는 사람들"
            title={
              <>
                <p>대학병원 20년 경험의</p>
                <p>혈관 특화 전문의</p>
              </>
            }
          />

          <div
            className="flex flex-col
          xl:mt-15 xl:flex-row-reverse xl:justify-between xl:items-center"
          >
            <div className="pr-5 self-end">
              <Link
                target="_blank"
                rel="noopener noreferrer"
                href="/about/doctors"
                className="self-end mt-5 px-2.5 py-1.5 inline-block rounded-lg border border-[#FD7740]
              xl:mt-0 xl:px-7 xl:py-2.5 xl:rounded-full"
              >
                <div
                  className="flex items-center gap-1
                "
                >
                  <span
                    className="font-semibold text-[15px] text-[#FD7740]
                  xl:text-lg"
                  >
                    의료진 모두 보기
                  </span>
                  <ArrowRight size={20} color="#FD7740" />
                </div>
              </Link>
            </div>

            <ul
              className="mt-5 px-5 grid grid-cols-3 justify-items-center gap-0.5
  xl:mt-0 xl:flex xl:items-center"
            >
              {doctors.map((doctor) => {
                const isActive = activeDoctor.id === doctor.id;

                return (
                  <li key={doctor.id} className="w-full">
                    <button
                      type="button"
                      onClick={() => {
                        const targetIndex = doctors.findIndex(
                          (item) => item.id === doctor.id,
                        );

                        if (targetIndex >= 0) {
                          goToIndex(targetIndex);
                        }
                      }}
                      className={`py-2 w-full h-full flex justify-center items-center font-semibold
            xl:px-5 xl:py-2.5
            ${isActive ? `rounded-[10px] bg-[#171719] text-white` : `text-[#A39B96]`}
          `}
                    >
                      {doctor.name} {doctor.position}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div
            className="mt-3
          xl:mt-5"
          >
            <div className="xl:grid xl:grid-cols-[7fr_3fr] xl:gap-20">
              <div
                className="relative px-5 w-full overflow-hidden
              xl:pl-5 xl:pr-0 xl:grid xl:grid-cols-[5.25fr_4.75fr] xl:gap-x-10"
              >
                <Swiper
                  slidesPerView={1}
                  spaceBetween={0}
                  onSwiper={(swiper) => {
                    swiperRef.current = swiper;
                  }}
                  onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
                  className="w-full overflow-hidden"
                >
                  {doctors.map((doctor, index) => (
                    <SwiperSlide key={doctor.id}>
                      <DoctorPhotoCard
                        doctor={doctor}
                        isActive={index === safeActiveIndex}
                      />
                    </SwiperSlide>
                  ))}
                </Swiper>

                <div
                  className="mt-5
                xl:mt-0 xl:flex xl:flex-col xl:justify-center xl:items-start"
                >
                  <p
                    className={`mx-auto w-9/10 break-keep ${jejuMyeongjo.className} text-center text-lg text-[#164534]
                  xl:w-full xl:text-left xl:text-2xl`}
                  >
                    “{activeDoctor.quote}”
                  </p>

                  <div
                    className="mt-3 flex justify-center items-center font-bold gap-2.5
                  xl:mt-10 xl:gap-2"
                  >
                    <div
                      className="flex items-center gap-1
                    xl:gap-1.5  
                    "
                    >
                      <h2
                        className="text-xl text-[#262C35]
                      xl:text-[32px]"
                      >
                        {activeDoctor.name}
                      </h2>
                      <span
                        className="text-xl text-[#262C35]
                      xl:relative xl:top-0.5 xl:text-2xl"
                      >
                        {activeDoctor.position}
                      </span>
                    </div>
                    <span
                      className="py-0.5 px-2.5 rounded-full bg-[#AE8F82] text-sm text-white
                    xl:text-[15px]"
                    >
                      {activeDoctor.category}
                    </span>
                  </div>

                  <ul
                    className="hidden
                  xl:block xl:mt-5 xl:space-y-1 xl:font-medium xl:text-lg xl:text-[#555555]"
                  >
                    {activeDoctor.histories.map((history, index) => (
                      <li key={`${index}-${history}`} className="flex gap-3">
                        <span aria-hidden="true">•</span>
                        <span>{history}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div
                className="hidden
              xl:relative xl:flex xl:opacity-50"
              >
                {stackedDoctors.slice(0, 5).map((doctor, index) => (
                  <button
                    key={doctor.id}
                    type="button"
                    onClick={() => {
                      const targetIndex = doctors.findIndex(
                        (item) => item.id === doctor.id,
                      );

                      if (targetIndex >= 0) {
                        goToIndex(targetIndex);
                      }
                    }}
                    className="absolute left-1/2 top-1/2 aspect-[0.95/1] w-75 overflow-hidden rounded-3xl bg-white shadow-[0_16px_45px_rgba(0,0,0,0.08)] transition-transform duration-300"
                    style={{
                      zIndex: stackedDoctors.length - index,
                      transform: `translate(calc(-50% + ${
                        index * 10
                      }px), calc(-50% + ${index * 3}px))`,
                      opacity: 1 - index * 0.08,
                    }}
                    aria-label={`${doctor.name} ${doctor.position} 보기`}
                  >
                    <DoctorProfileImage name={doctor.name} profilePath={doctor.managed.profilePath} className="absolute inset-0 h-full w-full object-contain object-bottom" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className="mt-8 flex justify-center items-center gap-3.5
          xl:mt-5"
          >
            <button
              type="button"
              onClick={handlePrev}
              disabled={!canGoPrev}
              aria-label="이전 의료진"
              className={canGoPrev ? 'text-[#666666]' : 'text-[#D0D0D0]'}
            >
              <ArrowLeft />
            </button>

            <div className="flex items-center gap-2.5 font-semibold">
              <span className="text-[#D0D0D0]">{safeActiveIndex + 1}</span>
              <span className="text-[#D0D0D0]">/</span>
              <span className="text-[#666666]">{doctors.length}</span>
            </div>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext}
              aria-label="다음 의료진"
              className={canGoNext ? 'text-[#666666]' : 'text-[#D0D0D0]'}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      </FadeInUp>
    </section>
  );
}

function DoctorPhotoCard({
  doctor,
  isActive,
}: {
  doctor: Doctor;
  isActive: boolean;
}): React.ReactNode {
  return (
    <div
      className="rounded-xl border border-gray-200 bg-white overflow-clip
      xl:rounded-[20px]"
    >
      <div className="relative w-full aspect-[1/1.197] bg-[#F2F2F2]">
        <DoctorProfileImage name={doctor.name} profilePath={doctor.managed.profilePath} className="absolute inset-0 h-full w-full object-contain object-bottom" loading={isActive ? "eager" : "lazy"} />

        <div
          className="absolute left-0 bottom-0 w-full grid grid-cols-2 text-center font-bold text-white
          xl:text-[22px]"
        >
          <DoctorPendingButton className="py-3 bg-[#319681] xl:py-5">휴진일정</DoctorPendingButton>

          <DoctorPendingButton className="py-3 bg-[#045545] xl:py-5">예약하기</DoctorPendingButton>
        </div>
      </div>
    </div>
  );
}
