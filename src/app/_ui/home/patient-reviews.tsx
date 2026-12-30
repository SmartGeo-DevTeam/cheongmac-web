'use client';

import { useMedicalFields } from '@/app/_providers/navigation-provider';
import FadeInUp from '@/app/_components/common/fade-in-up';
import HomeMainSectionHeading from '@/app/_ui/home/main-section-heading';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import type { getHomeReviewData } from '@/app/_lib/community/cases/reviews.server';
import { UserRound } from 'lucide-react';
import MaskedName from '@/app/_components/common/masked-name';
type Props = Awaited<ReturnType<typeof getHomeReviewData>>;
const placeholder = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#e9eeec"/><text x="300" y="300" fill="#82908b" text-anchor="middle" font-family="sans-serif" font-size="24">NO IMAGE</text></svg>');
const login = '/signin?callbackURL=%2Fcommunity%2Fcases';
export default function HomePatientReviews({member,cards,motion}:Props) {
  const { fields } = useMedicalFields();
  const reviewCategories = fields.filter((item) => item.leaf || item.id === 'dialysis-access');
  const [selected, setActiveCategory] = useState('');
  const activeCategory = reviewCategories.find((item) => item.id === selected)?.id ?? reviewCategories[0]?.id;

  const [isAfterVisible, setIsAfterVisible] = useState(false);

  const card=cards.find(c=>c.category===activeCategory);
  const more=member?'/community/cases':login;
  const detail=member&&card?'/community/cases/'+card.id:more;
  const mainReview={
    beforeImageSrc:card?.before??placeholder,
    afterImageSrc:card?.after??placeholder,
    beforeImageAlt:'치료 전',afterImageAlt:!member&&card?.after?'치료 후 (로그인 후 선명하게 보기)':'치료 후',
    quote:card?.demo?card.title:card?.quote||card?.title||'등록된 치료 후기가 없습니다.',
    patientName:card?.patient??(card?.demo?'김*숙':'익명'),
    age:card?.age??(card?.demo?34:undefined),gender:card?.sex??(card?.demo?'여성':undefined),
    treatment:card?.treatment??(card?.demo?'예시 치료':'미등록'),
    doctorName:card?.doctors||(card?.demo?'예시 의료진':'미등록'),
  };
  const videoReviews=Array.from({length:Math.max(3,motion.length)},(_,i)=>{
    const row=motion[i];
    return {id:row?.id??'placeholder-'+i,imageSrc:row?.image??placeholder,imageAlt:'치료 후기 이미지',
      keywords:row?.keywords?.length?row.keywords:['치료 후기','회원 전용','관련 키워드'],title:row?.title??'치료 후기 미리보기',href:member&&row?'/community/cases/'+row.id:more};
  });

  return (
    <FadeInUp>
      <section
        className="mt-15 max-w-7xl
    xl:mx-auto"
      >
        <HomeMainSectionHeading
          usePaddingHorizontal
          eyebrow="치료후기"
          title={
            <>
              <p>치료 후 마주할 놀라운 변화,</p>
              <p>먼저 경험한 분들의 이야기</p>
            </>
          }
          description={
            <>
              <p>청맥을 만나고 혈관 건강과 삶의 활력을 되찾은 분들.</p>
              <p>
                전문의의 정확한 진단과 치료가 어떤 변화를 만드는지 직접 확인해
                보세요.
              </p>
            </>
          }
        />

        <div
          className="mt-10 pl-5
        xl:mt-8 xl:flex xl:min-w-0 xl:justify-between xl:items-center"
        >
          <ul
            className="min-w-0 pr-5 py-1 flex items-center gap-2 rounded-[10px] bg-[#F7F7F7] whitespace-nowrap overflow-scroll
            "
          >
            {reviewCategories.map((category) => {
              const isActive = activeCategory === category.id;

              return (
                <li key={category.id}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveCategory(category.id);
                      setIsAfterVisible(false);
                    }}
                    className={`px-4 py-2 rounded-[10px] font-semibold text-[15px]
                      ${isActive ? 'bg-[#1B705B] text-white' : 'bg-transparent text-[#1B705B]'}
                      `}
                  >
                    {category.label}
                  </button>
                </li>
              );
            })}
          </ul>

          <div
            className="hidden shrink-0
          xl:flex"
          >
            <div className="pr-5 self-end">
              <Link
                href={more}
                className="self-end
              xl:flex xl:items-center"
              >
                <span
                  className="font-semibold text-[15px] text-[#D3BBA2]
                xl:hidden"
                >
                  + 전체보기
                </span>
                <div
                  className="hidden
                  xl:px-5 xl:py-2.5 xl:flex xl:items-center xl:gap-2"
                >
                  <span className="font-bold text-[#93755B]">
                    더 많은 사례 보기
                  </span>
                  <ArrowRight size={20} color="#93755B" />
                </div>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-4 px-5">
          <div
            className="flex flex-col rounded-xl overflow-clip
          xl:grid xl:grid-cols-[6fr_4fr] xl:items-stretch"
          >
            <div
              className="relative w-full aspect-square
            xl:flex xl:aspect-auto xl:h-full xl:min-h-80"
            >
              {/* Mobile: 터치 시 after 이미지 fade toggle */}
              <button
                type="button"
                onClick={() => setIsAfterVisible((prev) => !prev)}
                className="relative block w-full h-full xl:hidden"
                aria-label="치료 전후 사진 보기"
              >
                <Image
                  src={mainReview.beforeImageSrc}
                  alt={mainReview.beforeImageAlt}
                  unoptimized
                  fill
                  className="object-cover"
                />

                <Image
                  src={mainReview.afterImageSrc}
                  alt={mainReview.afterImageAlt}
                  unoptimized
                  fill
                  className={`object-cover transition-opacity duration-500 ease-out
                  ${isAfterVisible ? 'opacity-100' : 'opacity-0'}
                  `}
                />

                <p className="absolute left-1/2 top-5 -translate-x-1/2 px-3 py-1.5 rounded-sm bg-black font-bold text-sm text-white">
                  사진을 눌러보세요!
                </p>
              </button>

              {/* Desktop: before / after 둘 다 항상 노출 */}
              <div className="hidden w-full h-full xl:flex">
                <div className="relative w-1/2 h-full">
                  <Image
                    src={mainReview.beforeImageSrc}
                    alt={mainReview.beforeImageAlt}
                  unoptimized
                    fill
                    className="object-cover"
                  />
                </div>

                <div className="relative w-1/2 h-full">
                  <Image
                    src={mainReview.afterImageSrc}
                    alt={mainReview.afterImageAlt}
                  unoptimized
                    fill
                    className="object-cover"
                  />
                </div>
              </div>

              <div
                className="hidden
              xl:flex xl:absolute xl:left-1/2 xl:top-1/2 xl:-translate-x-1/2 xl:-translate-y-1/2 xl:w-12.5 xl:h-12.5"
              >
                <Image
                  src="/assets/icons/review-more.svg"
                  alt="more-btn"
                  fill
                />
              </div>
            </div>

            <div
              className="px-5 pb-5 flex flex-col items-center bg-[#A68E79]
            xl:px-10 xl:justify-center"
            >
              <p
                className="mt-8 font-semibold text-[15px] text-white
              xl:text-2xl"
              >
                {mainReview.quote}
              </p>

              <div
                className="mt-4 w-full grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-4
              xl:mt-5"
              >
                <span className="px-5 py-1.5 rounded-full bg-white font-bold font-sm text-[#394559]">
                  환자정보
                </span>

                <div className="flex items-center font-medium text-white">
                  <p>{<MaskedName name={mainReview.patientName}/>}</p>
                  {(mainReview.age!=null||mainReview.gender)&&<div className="flex items-center">
                    <span>({[mainReview.age!=null?mainReview.age+'세':null,mainReview.gender].filter(Boolean).join('·')})</span>
                  </div>}
                </div>

                <span className="px-5 py-1.5 rounded-full bg-white font-bold font-sm text-[#394559]">
                  치료정보
                </span>
                <p className="font-medium text-white">{mainReview.treatment}</p>

                <span className="px-5 py-1.5 rounded-full bg-white font-bold font-sm text-[#394559]">
                  담당의사
                </span>
                <div className="flex items-center gap-3 font-medium text-white">
                  <p>{mainReview.doctorName}</p>
                  <div
                    className="hidden relative w-11 h-11 rounded-full overflow-clip
                  xl:block"
                  >
                    <UserRound className="size-full p-2 bg-white/20" aria-hidden="true"/>
                  </div>
                </div>
              </div>

              <div
                className="mt-5 flex flex-col items-center
              xl:mt-15"
              >
                <p
                  className="break-keep text-center font-medium text-xs text-white
                xl:text-sm
              "
                >
                  {member?(card?.demo?'화면 확인용 예시 데이터입니다.':'치료 후기 상세 내용을 확인하세요.'):'로그인하면 치료 후 사진을 선명하게 보고 상세 후기를 읽을 수 있습니다.'}
                </p>
                <Link
                href={detail}
                  className="mt-3 px-15 py-2.5 inline-block rounded-full bg-[#93755B] font-bold text-white text-[15px]
                xl:mt-5 xl:py-3 xl:text-lg"
                >
                  {member?'자세히 보기':'로그인'}
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 px-5">
          <Link
                href={more}
            className="mx-auto py-2.5 w-8/10 flex justify-center items-center gap-1.5 rounded-full border border-[#93755B] font-semibold text-sm text-[#93755B]
          xl:hidden"
          >
            <span>더 많은 사례 보기</span>
            <ArrowRight size={18} />
          </Link>
        </div>

        <div
          className="mt-20 px-5 flex gap-4 overflow-x-scroll
        xl:justify-center xl:gap-6"
        >
          {videoReviews.map((review, index) => (
            <Link
                href={review.href}
              key={review.id}
              className={index % 2 === 1 ? 'mt-10 shrink-0' : 'shrink-0'}
            >
              <div
                className="relative w-50 aspect-3/4
              xl:w-[13vw]"
              >
                <Image
                  src={review.imageSrc}
                  alt={review.imageAlt}
                  fill
                  unoptimized
                  className="rounded-xl object-cover"
                />

              </div>

              <div
                className="mt-2 flex flex-wrap justify-center items-center gap-1.5
              xl:mt-3"
              >
                {review.keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="px-1 py-0.5 rounded-sm bg-[#8BC9B8] font-bold text-xs text-white
                  xl:px-2 xl:py-1 xl:text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>

              <p
                className="mt-1.5 font-bold
              xl:mt-3 xl:text-center xl:text-[26px]"
              >
                {review.title}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-10 px-5">
          <Link
                href={more}
            className="mx-auto py-2.5 w-8/10 flex justify-center items-center gap-1.5 rounded-full border border-[#93755B] font-semibold text-sm text-[#93755B]
          xl:hidden"
          >
            <span>더 많은 영상 보기</span>
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </FadeInUp>
  );
}
