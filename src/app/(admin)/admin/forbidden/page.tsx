import AdminForbidden from '@/app/_ui/admin/forbidden/screen';
export const dynamic = 'force-dynamic';
export default async function AdminForbiddenPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <AdminForbidden unavailable={(await searchParams).error === 'unavailable'} />;
}
