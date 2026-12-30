import Inner from '@/app/_components/common/inner';
import Image from 'next/image';

export default function IntroductionSocialMessage({message}:{message:{title:string;imgUrl:string;desc:string}}) {
  return (
    <section id="about-social-message">
      <div
        className="mt-15 border-b-2 border-b-strong
      xl:mt-50 xl:border-0"
      >
        <Inner usePaddingHorizontalInMobile={false}>
          <div
            className="grid grid-cols-1
            xl:grid-cols-2 xl:gap-5"
          >
            <div
              className="relative w-full aspect-375/220
            xl:aspect-square xl:rounded-xl xl:overflow-clip"
            >
              <Image
                src={message.imgUrl} unoptimized
                alt=""
                fill
                className="object-cover"
              />
            </div>
            <div
              className="px-5 pt-5 pb-20 space-y-3 text-center
          xl:flex xl:flex-col xl:justify-center xl: xl:items-center"
            >
              <p
                className="text-mo-label text-accent
              xl:text-[16px]"
              >
                {message.title}
              </p>
              <p
                className="whitespace-pre-line text-mo-title-1
              xl:text-pc-title-1"
              >
                {message.desc}
              </p>
            </div>
          </div>
        </Inner>
      </div>
    </section>
  );
}
