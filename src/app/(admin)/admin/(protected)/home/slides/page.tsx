import { listSlides } from '@/app/_lib/admin/home/slides/queries.server';
import SlideSection from '@/app/_ui/admin/home/slides/section';
export default async function Page(){return <SlideSection rows={await listSlides()}/>;}
