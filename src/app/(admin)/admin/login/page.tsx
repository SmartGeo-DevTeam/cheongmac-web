import { redirect } from 'next/navigation';
import AdminLogin from '@/app/_ui/admin/login/screen';
import { checkAdminAccess } from '@/app/_lib/auth/admin-authorization.server';
export const dynamic = 'force-dynamic';
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; stage?: string }> }) {
  const [access, params] = await Promise.all([checkAdminAccess(), searchParams]);
  if (access.ok) redirect('/admin');
  if (access.status === 403) redirect('/admin/forbidden');
  if (access.status === 503) redirect('/admin/forbidden?error=unavailable');
  return <AdminLogin identity={null} error={params.error === 'oauth' && params.stage === 'exchange' ? 'exchange' : params.error} />;
}
