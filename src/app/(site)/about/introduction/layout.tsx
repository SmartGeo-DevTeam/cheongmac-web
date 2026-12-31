import {hospital} from '@/app/_lib/hospital/queries.server';
import Breadcrumb from '@/app/_components/common/breadcrumb';
import PageHeader from '@/app/_components/common/page-header';
import type { ReactNode } from 'react';
import AboutIntroductionNavs from '@/app/_components/about/introduction/navigation';

export default async function AboutIntroductionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <Breadcrumb />
      <PageHeader title={(await hospital()).name+' 소개'} />
      <AboutIntroductionNavs />
      {children}
    </>
  );
}
