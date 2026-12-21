import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/app/_lib/supabase/server';
import { adminOrigin, clearGoogleProof, issueGoogleProof } from '@/app/_lib/auth/admin-google.server';

export async function GET(request: NextRequest) {
  const origin = adminOrigin();
  let destination = '/admin/login?error=oauth';
  try {
    await clearGoogleProof();
    const code = request.nextUrl.searchParams.get('code');
    if (code && !request.nextUrl.searchParams.has('error')) {
      const client = await createClient();
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (!error && data.session) {
        try {
          await issueGoogleProof(client, data.session.provider_token ?? undefined);
          destination = '/admin';
        } catch {
          await client.auth.signOut({ scope: 'local' });
        }
      }
    }
  } catch { /* fail closed; never log OAuth tokens or codes */ }
  const response = NextResponse.redirect(new URL(destination, origin), 303);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
