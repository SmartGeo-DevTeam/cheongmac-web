import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import AdminDashboard from '@/app/_ui/admin/dashboard/screen';
export default async function AdminPage() {
  const admin = await requireAdmin();
  return <AdminDashboard admin={admin} />;
}
