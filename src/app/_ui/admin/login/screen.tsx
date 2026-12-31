import { loginWithGoogle, logoutAdmin } from '@/app/_lib/auth/admin-actions';
import { Button } from '@/app/_components/shadcn/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/app/_components/shadcn/card';
import { Alert, AlertDescription } from '@/app/_components/shadcn/alert';

const messages = new Map([
  ['origin', '관리자 로그인 주소가 일치하지 않습니다. ADMIN_APP_ORIGIN을 확인해 주세요.'],
  ['signing', '관리자 세션 서명 키 설정을 확인해 주세요. (ADMIN_SESSION_SIGNING_KEY)'],
  ['config', 'Supabase 연결 설정을 확인해 주세요.'],
  ['start', 'Google 인증 요청을 시작할 수 없습니다.'],
  ['token', 'Google 인증 토큰을 받지 못했습니다.'],
  ['session', '로그인 세션을 검증하지 못했습니다.'],
  ['identity', 'Google 계정 정보가 일치하지 않습니다.'],
  ['verification', 'Google 계정 정보를 확인하지 못했습니다.'],
  ['proof', 'Google 인증 확인 중 오류가 발생했습니다.'],
  ['exchange', '인증 코드 교환에 실패했습니다. 같은 브라우저에서 로그인을 다시 시작해 주세요.'],
  ['logout', '로그아웃 처리에 실패했습니다. 다시 시도해 주세요.'],
]);

export default function AdminLogin({ identity, error }: { identity: { id: string; email?: string } | null; error?: string }) {
  return <main className="grid min-h-dvh place-items-center p-6">
    <Card className="w-full max-w-[380px] gap-4 break-words">
      <CardHeader><p className="text-xs font-semibold tracking-widest">CHEONGMAC</p><CardTitle>관리자 로그인</CardTitle><CardDescription>Google 계정으로 관리자 인증을 진행합니다.</CardDescription></CardHeader>
      <CardContent>
        {error && <Alert variant="destructive"><AlertDescription>{messages.get(error) ?? 'Google 인증에 실패했습니다. 다시 시도해 주세요.'}</AlertDescription></Alert>}
        <div className="grid gap-2">
        {identity ? <><p>Google 인증 완료: {identity.email ?? 'Google 계정'}</p><CardDescription>관리자 권한을 확인하려면 다시 로그인해 주세요.</CardDescription></> : <form action={loginWithGoogle}><Button type="submit" className="w-full">Google 계정으로 로그인</Button></form>}
        <form action={logoutAdmin}><Button type="submit" variant="outline" className="w-full">로그아웃 / 세션 초기화</Button></form>
        </div>
      </CardContent>
    </Card>
  </main>;
}
