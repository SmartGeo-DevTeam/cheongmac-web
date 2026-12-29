import Inner from '@/app/_components/common/inner';
import Image from 'next/image';
import DoctorDetailDesktopMoreLink from './desktop-more-link';
import DoctorDetailSectionHeading from './section-heading';


export default function DoctorDetailMedia({videos}:{videos:string[]}) {
  const items=videos.map((id,slot)=>({id,slot})).filter(v=>v.id);
  if(!items.length)return null;
  const playlist='https://www.youtube.com/watch_videos?video_ids='+items.map(item=>item.id).join(',');
  return (
    <section id="about-doctor-media">
      <div
        className="mt-14 grid grid-cols-1
        xl:mx-auto xl:mt-20 xl:max-w-7xl xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] xl:gap-5"
      >
        <DoctorDetailSectionHeading type="media" destination={playlist} />

        <Inner>
          <div
            className="mt-6 grid grid-cols-3 gap-2
              xl:mt-0 xl:gap-x-5 xl:gap-y-6"
          >
            {items.map(({id,slot}) => (
              <a href={'https://www.youtube.com/watch?v='+id} target="_blank" rel="noopener noreferrer"
                key={slot}
                className={`relative w-full aspect-video rounded-lg overflow-clip
                  xl:rounded-[20px]
                  ${slot === 0 ? 'col-span-3' : ['','col-start-1','col-start-2','col-start-3'][slot]}
                  `}
              >
                <Image unoptimized src={'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'} className="object-cover"
                  alt={(slot?'추가 영상 '+slot:'메인 영상')+' 유튜브에서 보기'} fill />
              </a>
            ))}
          </div>
        </Inner>
      </div>

      <DoctorDetailDesktopMoreLink type="media" destination={playlist} />
    </section>
  );
}
