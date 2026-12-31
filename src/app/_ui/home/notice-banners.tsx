import FadeInUp from '@/app/_components/common/fade-in-up';
import Link from 'next/link';
import { legacyBannerPath } from '@/app/_lib/admin/home/small-banners/model';
import { getHomeSmallBanners } from '@/app/_lib/admin/home/small-banners/queries.server';
function readableColor(hex:string){
 const c=hex.slice(1).match(/../g)?.map(n=>parseInt(n,16)/255)??[1,1,1];
 const [r,g,b]=c.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b>.179?'#20312c':'#fff';
}
export default function HomeNoticeBanners({ rows }: { rows: Awaited<ReturnType<typeof getHomeSmallBanners>> }) {
 if(!rows.length)return null;
 return <FadeInUp>
  <section className={'mt-15 grid gap-3 px-5 max-w-7xl mx-auto xl:mt-28 xl:gap-6 '+(rows.length===3?'md:grid-cols-3':rows.length===2?'md:grid-cols-2':'grid-cols-1')}>
   {rows.map(b=>legacyBannerPath(b.image_path)?(
    <Link key={b.id} href={b.link_url} className="relative aspect-375/133 overflow-hidden rounded-xl">
     <img src={'/'+b.image_path} className="absolute inset-0 size-full object-cover" alt={b.title} loading="lazy"/>
    </Link>
   ):<Link key={b.id} href={b.link_url}
    style={{backgroundColor:b.background_color,color:readableColor(b.background_color)}}
    className="relative isolate flex min-h-36 min-w-0 flex-col items-start justify-between gap-5 overflow-hidden rounded-xl p-5 xl:min-h-44 xl:p-7">
    <span className="max-w-[65%] break-keep [overflow-wrap:anywhere] font-bold text-lg xl:text-2xl">{b.title}</span>
    <span className="max-w-[60%] [overflow-wrap:anywhere] text-sm font-semibold">{b.link_label} <span aria-hidden="true">→</span></span>
    {b.image_path&&!legacyBannerPath(b.image_path)&&<img className="absolute bottom-0 right-0 aspect-square w-[35%] max-w-36 object-contain" src={'/api/resources/'+b.image_path} loading="lazy" alt=""/>}
   </Link>)}
  </section>
 </FadeInUp>;
}
