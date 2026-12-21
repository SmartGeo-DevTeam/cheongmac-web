import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseConfig } from '@/app/_lib/supabase/config';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  try {
    const { url, key } = getSupabaseConfig();
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          const next = NextResponse.next({ request });
          response.cookies.getAll().forEach(cookie => next.cookies.set(cookie));
          values.forEach(({ name, value, options }) => next.cookies.set(name, value, options));
          response = next;
        },
      },
    });
    // Refresh only. Never authorize a request in proxy alone.
    await client.auth.getUser();
  } catch { /* protected boundaries independently fail closed */ }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
