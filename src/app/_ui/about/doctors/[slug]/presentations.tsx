'use client';

import Inner from '@/app/_components/common/inner';
import type { Presentation } from '@/app/_types/clinic/presentation';
import { period } from '@/app/_lib/clinic/presentations';
import Image from 'next/image';
import { useState, useRef, useEffect } from 'react';
import Marquee from 'react-fast-marquee';

export default function DoctorDetailPresentations({ presentations }: { presentations: Presentation[] }) {
  const [expanded, setExpanded] = useState(false);
  const track=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=track.current;
    if(!root)return;
    // Measure only the text, independently of optional activity images.
    const measure=()=>{
      const bodies=root.querySelectorAll<HTMLElement>('[data-activity-text]');
      let height=0;
      bodies.forEach(body=>{height=Math.max(height,body.offsetHeight);});
      root.style.setProperty('--activity-body',height+'px');
    };
    const observer=new ResizeObserver(measure);
    const observe=()=>{
      observer.disconnect();
      root.querySelectorAll('[data-activity-text]').forEach(body=>observer.observe(body));
      measure();
    };
    const changes=new MutationObserver(observe);
    changes.observe(root,{childList:true,subtree:true});
    observe();
    return ()=>{changes.disconnect();observer.disconnect();};
  },[presentations]);
  if (!presentations.length) return null;
  return (
    <section id="about-doctor-presentation">
      <div
        className="pt-20 bg-linear-to-b from-white from-0% via-[#FFEAE2] via-66% to-white to-100%
        xl:pt-40"
      >
        <Inner>
          <div className="text-center">
            <h2
              className="text-mo-title-1
              xl:text-pc-title-1"
            >
              끊임없이 연구하여 <br className="xl:hidden" />
              의료계가 인정한 전문성
            </h2>
            <p
              className="mt-3 text-mo-body-2
              xl:mt-5 xl:text-pc-body-1"
            >
              수많은 SCI급 논문 발표와 전문 서적 번역, 국내외 학술 활동을 통해 의료계에서도 인정받는 전문성을
              이어가고 있습니다.
            </p>
          </div>
        </Inner>

        <div
          ref={track} className="mt-10 w-full overflow-hidden
          xl:mt-15"
        >
          <Marquee
            className="[&_.rfm-marquee]:items-start! [&_.rfm-initial-child-container]:items-start!"
            autoFill
            speed={50}
            direction="left"
            pauseOnHover
            gradient={false}
          >
            {presentations.map((presentation) => (
              <article
                key={presentation.id}
                className="mr-5 flex flex-col w-60 shrink-0 overflow-hidden rounded-lg bg-base shadow-sm xl:w-85"
              >
                {presentation.image_path ? (
                  <div className="relative aspect-170/180">
                    <Image
                      unoptimized
                      src={'/api/resources/' + presentation.image_path}
                      alt={presentation.title}
                      fill
                      sizes="(min-width:1280px) 340px,240px"
                      className="object-contain"
                    />
                  </div>
                ) : null}
                <div className="min-h-(--activity-body)"><div data-activity-text className="p-5">
                  <p className="text-sm text-[#9b3824]">
                    {[period(presentation), presentation.category].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-2 line-clamp-2 font-bold">{presentation.title}</p>
                  <p className="mt-2 line-clamp-3 text-sm">{presentation.subject || presentation.location}</p>
                </div></div>
              </article>
            ))}
          </Marquee>
        </div>
        <Inner>
          <div className="mt-10 text-center xl:mt-15">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="presentation-list"
              onClick={() => setExpanded(!expanded)}
              className="inline-block cursor-pointer px-5 py-2 rounded-full border border-default bg-base font-bold text-[14px] xl:px-10 xl:py-3 xl:text-[20px]"
            >
              {expanded ? '활동 이력 접기' : '활동 이력 전체보기 (' + presentations.length + '건)'}
            </button>
          </div>
          <ul id="presentation-list" hidden={!expanded} className="mt-8 divide-y divide-[#e5e5e5]">
            {expanded &&
              presentations.map((p) => (
                <li key={p.id} className="flex items-start gap-4 py-6">
                  {p.image_path && (
                    <a
                      href={'/api/resources/' + p.image_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative block size-20 shrink-0 xl:size-36"
                    >
                      <Image
                        unoptimized
                        fill
                        className="object-contain"
                        src={'/api/resources/' + p.image_path}
                        alt={p.title + ' 이미지 새 탭에서 보기'}
                      />
                    </a>
                  )}
                  <div className="min-w-0 space-y-2 whitespace-pre-line break-words">
                    <p className="text-sm text-[#9b3824]">
                      {[period(p), p.category, p.location].filter(Boolean).join(' · ')}
                    </p>
                    <h3 className="font-bold">{p.title}</h3>
                    {p.subject && <p>{p.subject}</p>}
                  </div>
                </li>
              ))}
          </ul>
        </Inner>
      </div>
    </section>
  );
}
