import { listSmallBanners } from '@/app/_lib/admin/home/small-banners/queries.server';
import BannerManager from '@/app/_ui/admin/home/small-banners/manager';
export default async function Page(){return <BannerManager rows={await listSmallBanners()}/>;}
