"use client";

import { useTransition } from 'react';
import { LogOut } from 'lucide-react';
import { DropdownMenuItem } from '@/app/_components/shadcn/dropdown-menu';
import { logoutAdmin } from '@/app/_lib/auth/admin-actions';

export default function AdminLogoutItem() {
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenuItem disabled={pending} onSelect={(event) => {
      event.preventDefault();
      startTransition(async () => { await logoutAdmin(); });
    }}>
      <LogOut />{pending ? '로그아웃 중...' : '로그아웃'}
    </DropdownMenuItem>
  );
}
