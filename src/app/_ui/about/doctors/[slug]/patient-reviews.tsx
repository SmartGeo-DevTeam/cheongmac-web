'use client';

import Image from 'next/image';
import Link from 'next/link';
import 'swiper/css';
import { Swiper, SwiperSlide } from 'swiper/react';
import DoctorDetailDesktopMoreLink from './desktop-more-link';
import DoctorDetailSectionHeading from './section-heading';
import DoctorDetailReviewCard from './review-card';
import MaskedName from '@/app/_components/common/masked-name';
import type {getDoctorReviews} from '@/app/_lib/community/cases/reviews.server';

export default function DoctorDetailPatientReviews({reviews}:{reviews:Awaited<ReturnType<typeof getDoctorReviews>>}) {
  return (
    <section id="about-doctor-review">
      <div
        className="mt-5 grid grid-cols-1
          xl:mx-auto xl:mt-20 xl:max-w-7xl xl:w-full xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] xl:gap-5"
      >
        <DoctorDetailSectionHeading type={'review'} />

        <div
          className="my-5 min-w-0
            xl:my-0 xl:pl-5 xl:mr-[calc((80rem-100vw)/2)]"
        >
          {reviews===null ? <Link className="block px-5 text-secondary" href="/signin?callbackURL=%2Fcommunity%2Fcases">로그인 후 환자 후기를 확인해 주세요.</Link> : !reviews.length ? <p className="px-5 text-secondary">등록된 후기가 없습니다.</p> : <Swiper
            className="w-full"
            slidesPerView={1.1}
            slidesOffsetBefore={20}
            slidesOffsetAfter={20}
            spaceBetween={28}
            breakpoints={{
              1280: {
                slidesPerView: 4.5,
                spaceBetween: 20,
                slidesOffsetBefore: 0,
                slidesOffsetAfter: 100,
              },
            }}
            grabCursor
          >
            {reviews.map((review) => (
              <SwiperSlide key={review.id}>
                <Link href={`/community/cases/${review.id}`}>
                  <div
                    className="relative w-full aspect-square rounded-2xl overflow-clip
                      xl:rounded-[20px]"
                  >
                    <Image
                      unoptimized src={review.image}
                      alt={`${review.name} 환자 후기`}
                      fill
                      className="object-cover"
                    />
                  </div>

                  <div className="mt-4 flex flex-col gap-4">
                    <DoctorDetailReviewCard label="환자정보">
                      <MaskedName name={review.name} suffix={review.demo?'':'님'}/>
                      {review.info&&<span>({review.info})</span>}
                    </DoctorDetailReviewCard>

                    <DoctorDetailReviewCard label="치료정보">{review.treatment}</DoctorDetailReviewCard>
                  </div>
                </Link>
              </SwiperSlide>
            ))}
          </Swiper>}
        </div>
      </div>

      <DoctorDetailDesktopMoreLink type="review" />
    </section>
  );
}
