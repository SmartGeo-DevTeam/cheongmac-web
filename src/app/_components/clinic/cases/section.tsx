import { getMemberReviews, noImage } from '@/app/_lib/community/cases/reviews.server';
import { signedIn } from '@/app/_lib/auth/member.server';
import { getMedicalFields } from '@/app/_lib/navigation/navigation.server';
import ClinicLinkButton from '@/app/_components/clinic/link-button';
import SectionHeading from '@/app/_components/clinic/section-heading';
import Inner from '@/app/_components/common/inner';
import type { ClinicCasePreview } from '@/app/_types/vascular/clinic-case';
import type { ReactNode } from 'react';
import ClinicCasesCarousel from './carousel';

type ClinicCasesProps = {
  id: string;
  items: readonly ClinicCasePreview[];
  categoryId: string;
  title: ReactNode;
  description?: ReactNode;
};

/** 동맥·정맥 상세 페이지가 공유하는 치료사례 섹션. */
export default async function ClinicCases({
  id,
  items: _items,
  categoryId,
  title,
  description,
}: ClinicCasesProps) {
  const { fields } = await getMedicalFields();
  const categoryLabel = fields.find((item) => item.id === categoryId)?.label;
  if (!categoryLabel) return null;
  const member=await signedIn();
  const moreHref = '/community/cases?tab=before-after&category=' + categoryId;
  const records=member?(await getMemberReviews()).filter(r=>r.post.category===categoryId&&r.post.kind!=='interviews').slice(0,3):[];
  const items:ClinicCasePreview[]=records.map(({post})=>({id:post.id,href:'/community/cases/'+post.id,title:post.title,description:post.description,image:post.kind==='interviews'?noImage:post.image,imageAlt:'치료 사례 이미지',patient:post.patient,age:post.age,sex:post.sex}));
  if(!member)items.push({id:categoryId,href:'/signin?callbackURL=%2Fcommunity%2Fcases',title:categoryLabel+' 치료 사례',description:'회원 로그인 후 확인하실 수 있습니다.',image:noImage,imageAlt:'이미지 없음'});
  return (
    <section id={id}>
      <Inner>
        <SectionHeading
          mtVariant="lg"
          label="Cases · 치료 사례"
          labelVariant="disabled"
          title={title}
          description={description}
        />
      </Inner>

      {items.length>0&&<ClinicCasesCarousel
        id={id}
        items={items}
        categoryLabel={categoryLabel}
      />}

      <Inner>
        <div
          className={`mt-10 flex justify-center items-center
            xl:mt-20`}
        >
          <ClinicLinkButton href={moreHref} title="치료사례 더보기" />
        </div>
      </Inner>
    </section>
  );
}
