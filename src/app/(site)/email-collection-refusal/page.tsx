import {hospital} from '@/app/_lib/hospital/queries.server';
import Breadcrumb from '@/app/_components/common/breadcrumb';
import PageHeader from '@/app/_components/common/page-header';
import Body from '@/app/_components/document/body';
import P from '@/app/_components/document/p';
import Image from 'next/image';

export default async function EmailCollectionRefusalPage() {
  return (
    <>
      <Breadcrumb />

      <PageHeader title="이용 약관" />

      <Body>
        <div
          className="flex flex-col items-center gap-5
          xl:px-50 xl:flex-row xl:gap-12"
        >
          <div
            className="shrink-0 relative size-25
            xl:size-36"
          >
            <Image src={`/document/mail.svg`} alt="" fill />
          </div>

          <div>
            <P bold>
              {(await hospital()).name}은 본 서비스 내 이메일 주소의 무단 수집을 거부합니다.
            </P>
            <P
              className="mt-5
              xl:mt-2"
            >
              자동 수집 장치를 이용한 이메일 추출 등 부당한 방법으로 이메일
              주소를 획득하거나 광고성 정보를 전송할 경우 관련 법령에 따라
              처벌될 수 있습니다.
            </P>
            <P
              muted
              className="mt-5
              xl:mt-4"
            >
              게시일: 2026년 MM월 DD일
            </P>
          </div>
        </div>
      </Body>
    </>
  );
}
