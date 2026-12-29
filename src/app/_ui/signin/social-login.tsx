import { startLogin } from '@/app/_lib/auth/member-actions';
import LoginPendingButton from '@/app/_components/site/login-pending-button';

export default function SocialLogin({ returnTo }: { returnTo: string }) {
  return (
    <form action={startLogin} className="grid gap-3">
      <input type="hidden" name="callbackURL" value={returnTo} />
      <LoginPendingButton provider="google" className="border border-[#dadce0] bg-white text-[#1f1f1f] hover:bg-[#f7f9fc] hover:text-[#1f1f1f]">
        <svg aria-hidden="true" className="absolute left-5 size-5" viewBox="0 0 48 48">
          <path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.52h11.84a10.12 10.12 0 0 1-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.18Z"/>
          <path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.32l-7.11-5.52A13.2 13.2 0 0 1 24 37.25c-5.73 0-10.58-3.87-12.31-9.08H4.34v5.7A22 22 0 0 0 24 46Z"/>
          <path fill="#FBBC05" d="M11.69 28.17a13.27 13.27 0 0 1 0-8.34v-5.7H4.34a22 22 0 0 0 0 19.74Z"/>
          <path fill="#EA4335" d="M24 10.75c3.23 0 6.12 1.11 8.4 3.28l6.3-6.3A21.08 21.08 0 0 0 24 2 22 22 0 0 0 4.34 14.13l7.35 5.7C13.42 14.62 18.27 10.75 24 10.75Z"/>
        </svg>
        구글로 로그인
      </LoginPendingButton>
      <LoginPendingButton provider="custom:naver" className="bg-[#03c75a] text-white hover:bg-[#03b653] hover:text-white">
        <svg aria-hidden="true" className="absolute left-5 size-5" viewBox="0 0 20 20">
          <path fill="currentColor" d="M1 1h6l6 9V1h6v18h-6l-6-9v9H1z"/>
        </svg>
        네이버로 로그인
      </LoginPendingButton>
      <LoginPendingButton provider="kakao" className="bg-[#fee500] text-[#191919] hover:bg-[#f6dc00] hover:text-[#191919]">
        <svg aria-hidden="true" className="absolute left-5 size-5" viewBox="0 0 20 20">
          <path fill="currentColor" d="M10 2C4.8 2 1 5.2 1 9c0 2.5 1.6 4.7 4.3 5.9L4.2 19l4.7-3.1L10 16c5 0 9-3.1 9-7s-4-7-9-7"/>
        </svg>
        카카오로 로그인
      </LoginPendingButton>
    </form>
  );
}
