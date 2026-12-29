'use client';

import FadeInUp from '@/app/_components/common/fade-in-up';
import {useState} from 'react';
import Image from 'next/image';
import Marquee from 'react-fast-marquee';

import type {PartnerItem} from '@/app/_types/guide/partner';
export default function HomePartners({partners}:{partners:PartnerItem[]}) {
  if(!partners.length)return null;
  return (
    <FadeInUp>
      <section
        className="my-20 overflow-hidden opacity-50
      xl:my-28"
      >
        <div>
          <Marquee autoFill gradient={false} speed={35} pauseOnHover={false}>
            {partners.map((partner) => (
              <PartnerLogo key={`top-${partner.id}`} partner={partner} />
            ))}
          </Marquee>

          <div className="mt-6 xl:mt-10">
            <Marquee
              autoFill
              gradient={false}
              speed={35}
              direction="right"
              pauseOnHover={false}
            >
              {[...partners].reverse().map((partner) => (
                <PartnerLogo key={`bottom-${partner.id}`} partner={partner} />
              ))}
            </Marquee>
          </div>
        </div>
      </section>
    </FadeInUp>
  );
}

function PartnerLogo({ partner }: { partner: PartnerItem }) {
  const [failed,setFailed]=useState('');
  return (
    <div
      className="mx-5 relative w-[82px] aspect-[82/24] shrink-0
      xl:mx-10 xl:w-[164px]"
    >
      {partner.imageSrc&&partner.imageSrc!==failed?<Image unoptimized onError={()=>setFailed(partner.imageSrc)}
        src={partner.imageSrc}
        alt={partner.name}
        fill
        className="object-contain"
      />:<span className="absolute inset-0 flex items-center justify-center text-center break-keep font-bold text-xs xl:text-lg">{partner.name}</span>}
    </div>
  );
}
