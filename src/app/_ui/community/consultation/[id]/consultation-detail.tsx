import {HospitalName} from '@/app/_providers/hospital';
import { getMedicalFields } from '@/app/_lib/navigation/navigation.server';
import Inner from '@/app/_components/common/inner';
import MaskedName from '@/app/_components/common/masked-name';
import { LockKeyhole } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { type ConsultationItem } from '@/app/_data/community/consultation/consultations';
import RichBody from '@/app/_components/common/rich-body';
import Reply from './reply';
import ConsultationSidebar from './consultation-sidebar';

async function ConsultationCategoryBadge({ item }: { item: ConsultationItem }) {
  const { fields } = await getMedicalFields();
  const field = fields.find((f) => f.id === item.category);
  return (
    <span
      className="inline-block px-3 py-1 rounded-full bg-gray-50 font-semibold text-[12px]
      xl:px-5 xl:py-1.5 xl:text-[15px]
    "
    >
      {field ? [field.groupName, field.label].join(' | ') : '기타'}
    </span>
  );
}

export default function ConsultationDetail({
  item,
  listHref,
}: {
  item: NonNullable<Awaited<ReturnType<typeof import('@/app/_lib/community/consultation/queries.server').consultationDetail>>>;
  listHref: string;
}) {
  return (
    <section id="community-consultation-detail">
      <Inner>
        <div
          className="mt-5 grid
          xl:mt-10 xl:grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)] xl:gap-x-6 xl:items-start"
        >
          <div>
            <article className="xl:px-15 xl:py-10 xl:rounded-[20px] xl:border xl:border-default ">
              <div
                className="border-b border-default pb-4
                xl:pb-3"
              >
                <ConsultationCategoryBadge item={item} />
                <div className="xl:flex xl:justify-between xl:items-end">
                  <h2
                    className="mt-1 grid font-bold text-[20px]
                    xl:mt-2 xl:text-pc-heading-1"
                  >
                    {item.isPrivate ? (
                      <LockKeyhole
                        aria-hidden="true"
                        className="mt-1 size-5 shrink-0"
                      />
                    ) : null}
                    {item.title}
                  </h2>

                  <div
                    className="mt-1 flex justify-end items-center gap-1 text-tertiary text-[12px]
                    xl:text-[16px]
                    "
                  >
                    {item.author ? (
                      <MaskedName name={item.author} />
                    ) : (
                      <span>익명</span>
                    )}

                    <span className="size-1 shrink-0 rounded-full bg-gray-300" />

                    <time dateTime={item.date} className="font-medium">
                      {item.date.replaceAll('-', '.')}
                    </time>
                  </div>
                </div>
              </div>

                <div
                  className="mt-5
                "
                >
                  {item.imageSrc ? (
                    <div
                      className="mb-5 w-full
                      xl:mx-auto xl:w-1/2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageSrc}
                        alt="상담 내용에 첨부한 이미지"
                        loading="lazy"
                        className="block h-auto w-full"
                      />
                    </div>
                  ) : null}

                  <RichBody body={item.body}/>
                </div>
            </article>

            {item.reply ? (
              <article
                className="mt-10 px-4 py-5 rounded-[20px] border border-default
                xl:mt-5 xl:px-15 xl:py-10"
              >
                <div
                  className="flex items-center gap-3
                  xl:gap-6"
                >
                  <div
                    className="relative size-15 rounded-full overflow-clip
                    xl:size-22.5"
                  >
                    {item.doctor?.photo?<Image src={item.doctor.photo} alt={item.doctor.name} unoptimized fill className="object-cover object-top"/>:<span className="grid size-full place-items-center bg-gray-100 text-sm">{item.doctor?.name.slice(0,1)??'의'}</span>}
                  </div>
                  <div>
                    <h3
                      className="font-semibold text-orange-600 text-[15px]
                      xl:text-[20px]"
                    >
                      {item.doctor
                        ? `${item.doctor.department} ${item.doctor.name}`
                        : <><HospitalName/> 의료진</>}
                    </h3>
                    <p
                      className="font-medium text-tertiary text-[12px]
                      xl:text-[16px]"
                    >
                      전문 의료진의 답변
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-t-default" />

                <div
                  className="mt-5 text-mo-body-2
                  xl:font-normal xl:text-[20px]"
                >

                  <RichBody body={item.reply}/>
                </div>

                <p
                  className="mt-5 text-tertiary text-mo-caption
                  xl:text-pc-caption"
                >
                  {item.demo?"* 화면 확인용 예시입니다. ":""}정확한 진단은 의료진의
                  대면 진료가 필요합니다.
                </p>

                <p
                  className="mt-5 text-right font-medium text-tertiary text-[12px]
                  xl:text-[16px]"
                >
                  답변작성일 {item.answered?.replaceAll('-', '.')}
                </p>
              </article>
            ) : null}
            {item.responder&&<Reply id={item.id} {...item.responder} initial={item.reply?JSON.stringify(item.reply):undefined}/>}
          </div>

          <div
            className="mt-10 flex justify-center
            xl:mt-15 xl:col-start-1 xl:col-span-2"
          >
            <Link
              href={listHref}
              className="inline-flex px-7 py-3 rounded-full border border-green-900 font-bold text-green-900 text-[14px]
              xl:mb-20 xl:px-10 xl:py-4 xl:text-[16px]"
            >
              목록보기
            </Link>
          </div>

          <div className="xl:col-start-2 xl:row-start-1 xl:px-7 xl:py-10 xl:h-full xl:rounded-[20px] xl:border xl:border-default">
            <ConsultationSidebar item={item} />
          </div>
        </div>
      </Inner>
    </section>
  );
}
