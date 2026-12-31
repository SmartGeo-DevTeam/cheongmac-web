import RequestButton from './request-button';
import {getGoogleAdminIdentity} from '@/app/_lib/auth/admin-google.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import { logoutAdmin } from '@/app/_lib/auth/admin-actions';
import { Button } from '@/app/_components/shadcn/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/app/_components/shadcn/card';
export default async function AdminForbidden({ unavailable }: { unavailable: boolean }) {
  const identity=unavailable?null:await getGoogleAdminIdentity();
  let status='';
  if(identity){
    try{
      const {data,error}=await createMemberClient().rpc('admin_request_access',{p_actor:identity.id,p_submit:false});
      if(!error)status=data;
    }catch{status=''}
  }
  return <main className="grid min-h-dvh place-items-center p-6"><Card className="w-full max-w-[380px] gap-4 break-words"><CardHeader><CardTitle>{unavailable ? '권한 확인 불가' : '접근 권한 없음'}</CardTitle><CardDescription>{unavailable ? '잠시 후 다시 로그인해 주세요.' : '활성 관리자 권한이 필요합니다.'}</CardDescription></CardHeader><CardContent className="grid gap-3">
  {identity&&<p className="text-sm">{identity.email}</p>}
  {identity&&!status&&<p role="alert">권한 요청 상태를 확인할 수 없습니다.</p>}
  {(status==='available'||status==='pending')&&<RequestButton requested={status==='pending'}/>}
  <form action={logoutAdmin}><Button type="submit" variant="outline" className="w-full">로그아웃 / 계정 변경</Button></form></CardContent></Card></main>;
}
