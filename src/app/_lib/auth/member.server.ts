import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { getSupabaseConfig } from '@/app/_lib/supabase/config';
import { isMember, memberCookie } from './member';

export function memberOrigin() {
  const origin = process.env.MEMBER_APP_ORIGIN ||
    (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : process.env.ADMIN_APP_ORIGIN);
  if (!origin || !/^https:\/\//.test(origin) && !/^http:\/\/localhost(:\d+)?$/.test(origin)
      || new URL(origin).origin !== origin) throw Error('Invalid MEMBER_APP_ORIGIN');
  return origin;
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
