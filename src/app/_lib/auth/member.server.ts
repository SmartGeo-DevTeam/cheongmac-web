import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { getSupabaseConfig } from '@/app/_lib/supabase/config';
import { isMember, memberCookie } from './member';

// Only accept exact application origins. Never build OAuth URLs from an arbitrary Host.
export function memberOrigin(requestOrigin: string | null) {
  const production = 'https://cheongmac-web.vercel.app';
  if (requestOrigin === production) return production;

  const development = process.env.NODE_ENV === 'development';
  if (development && requestOrigin && /^http:\/\/localhost(:[0-9]+)?$/.test(requestOrigin)
      && new URL(requestOrigin).origin === requestOrigin) return requestOrigin;

  const configured = process.env.MEMBER_APP_ORIGIN || process.env.ADMIN_APP_ORIGIN;
  if (configured) {
    const url = new URL(configured);
    const host = url.hostname.replace(/\.$/, '');
    const local = host === 'localhost' || host.endsWith('.localhost') ||
      host === '[::1]' || host === '0.0.0.0' || host.startsWith('127.');
    if (!local && url.protocol === 'https:' && !url.username && !url.password &&
        url.pathname === '/' && !url.search && !url.hash &&
        (!requestOrigin || requestOrigin === url.origin)) return url.origin;
  }
  if (!requestOrigin && process.env.VERCEL_ENV === 'production') return production;
  if (!requestOrigin && development) return 'http://localhost:3000';
  throw Error('Invalid MEMBER_APP_ORIGIN');
}

export async function memberClient() {
  const jar = await cookies();
  const { url, key } = getSupabaseConfig();
  return createServerClient(url, key, {
    cookieOptions: memberCookie,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        for (const { name, value, options } of changes) jar.set(name, value, options);
      },
    },
  });
}

export const signedIn = cache(async () => {
  const jar = await cookies();
  if (!jar.has(memberCookie.name) && !jar.has(memberCookie.name + '.0')) return false;
  try {
    const client = await memberClient();
    const { data, error } = await client.auth.getUser();
    return !error && isMember(data.user);
  } catch {
    return false;
  }
});
