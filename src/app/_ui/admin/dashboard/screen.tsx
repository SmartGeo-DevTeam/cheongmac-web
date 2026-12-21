import type { AdminIdentity } from '@/app/_lib/auth/admin-authorization.server';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/app/_components/shadcn/card';
import { Badge } from '@/app/_components/shadcn/badge';
export default function AdminDashboard({ admin }: { admin: AdminIdentity }) {
  return <><div><h1 className="text-2xl font-semibold tracking-tight">관리자 대시보드</h1><p className="text-sm text-cm-muted-foreground">청맥 관리자 시스템</p></div><Card className="w-full max-w-md"><CardHeader><CardTitle>내 계정</CardTitle><CardDescription>관리자 접근 권한 확인 완료</CardDescription></CardHeader><CardContent className="grid gap-2"><p className="break-all text-sm">{admin.email}</p><div><Badge variant="secondary">{admin.role === 'super_admin' ? '최고 관리자' : '관리자'}</Badge></div></CardContent></Card></>;
}
