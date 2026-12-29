import { memberCookie } from '@/app/_lib/auth/member';
import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseConfig } from '@/app/_lib/supabase/config';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;
  const admin = /^\/(?:api\/)?admin(?:\/|$)/.test(path);
  if (!admin && (path === '/signin/callback' ||
      (!request.cookies.has(memberCookie.name) && !request.cookies.has(memberCookie.name + '.0')))) {
    return response;
  }
  try {
    const { url, key } = getSupabaseConfig();
    const client = createServerClient(url, key, {
      cookieOptions: admin ? undefined : memberCookie,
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
    if (admin) await client.auth.getUser();
    else await client.auth.getClaims();
  } catch { /* protected boundaries independently fail closed */ }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
export const config = { matcher: ['/admin/:path*', '/api/admin/:path*', '/((?!api/|_next/|assets/|review-editor-x/|.*\\..*).*)'] };
