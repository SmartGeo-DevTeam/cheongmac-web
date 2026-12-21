'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/app/_lib/supabase/server';
import { adminOrigin, clearGoogleProof } from './admin-google.server';

export async function loginWithGoogle() {
  let destination = '/admin/login?error=oauth';
  try {
    await clearGoogleProof();
    const client = await createClient();
    const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${adminOrigin()}/admin/callback`, scopes: 'openid email profile', queryParams: { prompt: 'select_account' } } });
    if (!error && data.url) destination = data.url;
  } catch { /* fail closed */ }
  redirect(destination);
}
export async function logoutAdmin() {
  await clearGoogleProof();
  let failed = false;
  try {
    const client = await createClient();
    const { error } = await client.auth.signOut({ scope: 'local' });
    failed = Boolean(error);
  } catch { failed = true; }
  redirect(failed ? '/admin/login?error=logout' : '/admin/login');
}
