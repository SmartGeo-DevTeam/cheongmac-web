import type { ReactNode } from 'react';
import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import AdminShell from '@/app/_ui/admin/layout/shell';
export const dynamic = 'force-dynamic';
export default async function AdminProtectedLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return <AdminShell admin={admin}>{children}</AdminShell>;
}
