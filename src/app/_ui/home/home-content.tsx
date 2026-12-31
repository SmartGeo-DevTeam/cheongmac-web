import { homeNews } from '@/app/_lib/admin/common/news/queries.server';
import { getHomeSmallBanners } from '@/app/_lib/admin/home/small-banners/queries.server';
import { getPublicDoctors } from '@/app/_lib/clinic/doctors.server';
import { getHomeSpecialties } from '@/app/_lib/home/specialties.server';
import { getHomeHero } from '@/app/_lib/home/hero.server';
// import Banners from './_sections/banners';
import HomeBanners from './banners';
import HomeHero from './hero';
import HomeFeaturedDoctors from './featured-doctors';
import HomeHospitalInfo from './hospital-info';
import HomeBrandMarquee from './brand-marquee';
import HomeNoticeBanners from './notice-banners';
import {getPartners} from '@/app/_lib/admin/common/organizations/queries.server';
import HomePartners from './partners';
import { getHomeReviewData } from '@/app/_lib/community/cases/reviews.server';
import HomePatientReviews from './patient-reviews';
import HomeSpecialties from './specialties';

export default async function HomeContent() {
  const [{ popups, slides }, specialties, doctors, reviews, partners, banners, notices] = await Promise.all([
    getHomeHero(), getHomeSpecialties(), getPublicDoctors(), getHomeReviewData(),
    getPartners(), getHomeSmallBanners(), homeNews(),
  ]);
  return (
    <>
      <HomeHero popups={popups} slides={slides} />
      {specialties.length > 0 && <HomeSpecialties specialties={specialties} />}
      <HomeFeaturedDoctors publicDoctors={doctors} />
      <HomeBanners />
      <HomeBrandMarquee />
      <HomePatientReviews {...reviews} />
      <HomeNoticeBanners rows={banners} />
      <HomeHospitalInfo notices={notices} />
      <HomePartners partners={partners} />
    </>
  );
}
