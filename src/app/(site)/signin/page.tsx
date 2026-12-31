import {hospital} from '@/app/_lib/hospital/queries.server';
import Link from 'next/link';
import { Card } from '@/app/_components/shadcn/card';
import { signedIn } from '@/app/_lib/auth/member.server';
import { memberPath } from '@/app/_lib/auth/member';
import { logoutMember } from '@/app/_lib/auth/member-actions';
import SocialLogin from '@/app/_ui/signin/social-login';

export async function generateMetadata(){
  const h=await hospital();
  return { title: `회원 로그인 | ${h.name}`, robots: { index: false, follow: false } };
}

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ callbackURL?: string; error?: string }>;
}) {
  const { callbackURL, error } = await searchParams;
  const returnTo = memberPath(callbackURL);
  const member = await signedIn();
  return (
    <section className="flex w-full min-h-[calc(100svh-8.25rem)] items-center justify-center bg-[#f6f9f8] px-4 py-8 xl:min-h-[calc(100svh-5rem)]">
      <Card className="w-full max-w-[460px] gap-7 rounded-3xl border-[#e3ebe8] bg-white px-6 py-10 text-center text-[#202521] sm:px-11">
        <div>
          <h1 className="text-[28px] font-bold">{member ? '로그인되어 있습니다' : '회원 로그인'}</h1>
          {!member && <p className="mt-2 text-[15px] text-[#596660]">자주 사용하는 계정으로 시작하세요.</p>}
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error === 'logout' ? '이 기기에서 로그아웃했지만 서버 연결을 확인하지 못했습니다.'
            : '로그인을 완료하지 못했습니다. 다시 시도해 주세요.'}
        </p>}
        {member ? (
          <div className="grid gap-4">
            <Link href={returnTo} className="rounded-xl bg-[#005846] py-3 font-bold text-white">계속하기</Link>
            <form action={logoutMember}><button type="submit" className="cursor-pointer underline">로그아웃</button></form>
          </div>
        ) : <SocialLogin returnTo={returnTo} />}
        <div className="flex justify-center gap-5 text-sm text-[#596660]">
          <Link href="/terms">이용약관</Link>
          <Link href="/privacy-policy">개인정보처리방침</Link>
        </div>
      </Card>
    </section>
  );
}
