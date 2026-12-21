import 'server-only';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { createClient } from '@/app/_lib/supabase/server';
import { getGoogleAdminIdentity } from './admin-google.server';

export type AdminRole = 'super_admin' | 'admin';
export type AdminIdentity = { id: string; email?: string; role: AdminRole };
type Access = { ok: true; admin: AdminIdentity } | { ok: false; status: 401 | 403 | 503 };

// Do not cache: role revocation must be checked at every protected boundary.
export async function checkAdminAccess(required?: AdminRole): Promise<Access> {
  const identity = await getGoogleAdminIdentity();
  if (!identity) return { ok: false, status: 401 };
  try {
    const client = await createClient();
    const { data, error } = await client.from('admin_users').select('role,is_active').eq('user_id', identity.id).maybeSingle();
    if (error) return { ok: false, status: 503 };
    if (!data || data.is_active !== true || (data.role !== 'admin' && data.role !== 'super_admin') || (required === 'super_admin' && data.role !== 'super_admin')) return { ok: false, status: 403 };
    return { ok: true, admin: { ...identity, role: data.role } };
  } catch { return { ok: false, status: 503 }; }
}
export async function requireAdmin(required?: AdminRole): Promise<AdminIdentity> {
  const result = await checkAdminAccess(required);
  if (!result.ok) redirect(result.status === 401 ? '/admin/login' : result.status === 503 ? '/admin/forbidden?error=unavailable' : '/admin/forbidden');
  return result.admin;
}
// Call inside each future Route Handler before accessing data.
export async function authorizeAdminApi(required?: AdminRole) {
  const result = await checkAdminAccess(required);
  if (result.ok) return { admin: result.admin, response: null };
  return { admin: null, response: NextResponse.json({ error: result.status === 401 ? 'unauthorized' : result.status === 403 ? 'forbidden' : 'unavailable' }, { status: result.status, headers: { 'Cache-Control': 'private, no-store' } }) };
}
