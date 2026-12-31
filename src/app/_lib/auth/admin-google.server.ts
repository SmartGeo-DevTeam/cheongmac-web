import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { createClient } from '@/app/_lib/supabase/server';

const NAME = 'cheongmac-admin-google';
const TTL = 8 * 60 * 60;
function secret() {
  const value = process.env.ADMIN_SESSION_SIGNING_KEY;
  if (!value || !/^[a-f0-9]{64}$/i.test(value)) throw new Error('Invalid admin signing key');
  return Buffer.from(value, 'hex');
}
export function adminOrigin() {
  const value = process.env.ADMIN_APP_ORIGIN?.trim();
  const fallback = 'https://cheongmac-web.vercel.app';
  if (!value) {
    if (process.env.NODE_ENV === 'development') return 'http://localhost:3000';
    if (process.env.VERCEL_ENV === 'production') return fallback;
    throw new Error('Missing ADMIN_APP_ORIGIN');
  }
  const url = new URL(value);
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password)
    throw new Error('Invalid ADMIN_APP_ORIGIN');
  if (url.hostname === 'localhost') {
    if (process.env.NODE_ENV === 'development' && url.protocol === 'http:') return url.origin;
    if (process.env.VERCEL_ENV === 'production') return fallback;
    throw new Error('Invalid ADMIN_APP_ORIGIN');
  }
  if (url.protocol !== 'https:') throw new Error('Invalid ADMIN_APP_ORIGIN');
  return url.origin;
}

export function adminLoginOrigin(source: string | null) {
  if (source === 'https://cheongmac-web.vercel.app') return source;
  if (process.env.NODE_ENV === 'development' && source === 'http://localhost:3000') return source;
  const origin = adminOrigin();
  if (source && source !== origin) throw Error('Unexpected admin origin');
  return origin;
}
export function checkSigningKey() { secret(); }

function sign(payload: string) { return createHmac('sha256', secret()).update(payload).digest('hex'); }
export async function clearGoogleProof() { (await cookies()).delete(NAME); }
export async function issueGoogleProof(client: Awaited<ReturnType<typeof createClient>>, providerToken: string | undefined) {
  if (!providerToken) throw new Error('Missing Google token');
  const { data: userData, error: userError } = await client.auth.getUser();
  const { data: claimsData, error: claimsError } = await client.auth.getClaims();
  const user = userData.user;
  const claims = claimsData?.claims;
  if (userError || claimsError || !user || !claims || claims.sub !== user.id || typeof claims.session_id !== 'string') throw new Error('Invalid session');
  const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${providerToken}` }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Google verification failed');
  const profile = await response.json();
  if (typeof profile.sub !== 'string' || profile.email_verified !== true || !user.identities?.some(identity => identity.provider === 'google' && identity.identity_data?.sub === profile.sub)) throw new Error('Google identity mismatch');
  const payload = Buffer.from(JSON.stringify({ uid: user.id, sid: claims.session_id, exp: Math.floor(Date.now()/1000)+TTL })).toString('base64url');
  (await cookies()).set(NAME, `${payload}.${sign(payload)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production' || process.env.ADMIN_APP_ORIGIN?.startsWith('https:') === true, sameSite: 'lax', path: '/', maxAge: TTL });
}
// Authentication only; STEP 06 must separately check active DB role on every protected boundary.
export async function getGoogleAdminIdentity() {
  try {
    const raw = (await cookies()).get(NAME)?.value;
    if (!raw) return null;
    const [payload, mac, extra] = raw.split('.');
    if (!payload || !mac || extra !== undefined || !/^[a-f0-9]{64}$/.test(mac) || !timingSafeEqual(Buffer.from(mac,'hex'), Buffer.from(sign(payload),'hex'))) return null;
    const proof = JSON.parse(Buffer.from(payload,'base64url').toString());
    if (typeof proof.exp !== 'number' || proof.exp <= Date.now()/1000) return null;
    const client = await createClient();
    const { data, error } = await client.auth.getUser();
    const claims = await client.auth.getClaims();
    if (error || claims.error || !data.user || data.user.id !== proof.uid || claims.data?.claims.sub !== proof.uid || claims.data?.claims.session_id !== proof.sid) return null;
    return { id: data.user.id, email: data.user.email };
  } catch { return null; }
}
