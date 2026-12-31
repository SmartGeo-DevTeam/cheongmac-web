'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/_components/shadcn/button';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/app/_components/shadcn/alert-dialog';
import { changeMemberRole } from '@/app/_lib/admin/members/actions';
import type { Member } from '@/app/_types/admin/member';
export default function RoleChangeDialog({ member }: { member: Member }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const grant = member.role === null;
  const label = grant ? '권한 부여' : '권한 회수';
  if (member.role === 'super_admin' || (grant && !member.google)) return null;
  return <AlertDialog open={open} onOpenChange={value => { if (!pending) { setOpen(value); setError(''); } }}>
    <AlertDialogTrigger asChild><Button size="sm" variant="outline" className={grant ? undefined : "text-cm-destructive hover:text-cm-destructive"}>{label}</Button></AlertDialogTrigger>
    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>관리자 {label}를 진행하시겠습니까?</AlertDialogTitle><AlertDialogDescription>{member.email ?? member.id} 계정의 {grant ? '관리자 접근 권한을 부여합니다.' : '관리자 접근 권한을 회수합니다. 계정은 유지되며 다시 권한을 받으려면 새로 요청해야 합니다.'}</AlertDialogDescription></AlertDialogHeader>
      {error && <p role="alert" className="text-sm text-cm-destructive">{error}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={pending}>취소</AlertDialogCancel><Button disabled={pending} variant={grant ? 'default' : 'destructive'} onClick={() => startTransition(async () => { try { const result = await changeMemberRole(member.id, grant); if (!result.ok) { setError(result.message ?? '변경 실패'); return; } setOpen(false); router.refresh(); } catch { setError('요청 결과를 확인하지 못했습니다. 목록을 새로고침해 주세요.'); } })}>{pending ? '처리 중…' : label}</Button></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>;
}
