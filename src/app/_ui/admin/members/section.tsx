import { requireAdmin } from '@/app/_lib/auth/admin-authorization.server';
import { listMembers } from '@/app/_lib/admin/members/queries.server';
import type { MemberKind } from '@/app/_types/admin/member';
import MemberDataTable from './data-table';
export default async function MemberSection({ kind, params }: { kind: MemberKind; params: { page?: string | string[]; focus?: string | string[]; q?: string | string[] } }) {
  await requireAdmin('super_admin');
  const n = Number(params.page ?? 1);
  const page = Number.isSafeInteger(n) && n > 0 ? Math.min(n, 2147483647) : 1;
  const focus = typeof params.focus === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.focus) ? params.focus : null;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 254) : '';
  const data = await listMembers(kind, page, focus, query);
  return <section className="min-w-0"><h1 className="text-2xl font-semibold">{kind === 'admins' ? '관리자 계정' : '사용자 계정'}</h1><MemberDataTable rows={data.rows} focus={focus} query={query} href={`/admin/members/${kind}`} page={data.page} total={data.total}/></section>;
}
