import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/app/_lib/supabase/server';
import { clearGoogleProof, issueGoogleProof } from '@/app/_lib/auth/admin-google.server';

export async function GET(request: NextRequest) {
  let destination = '/admin/login?error=oauth';
  try {
    await clearGoogleProof();
    const code = request.nextUrl.searchParams.get('code');
    if (code && !request.nextUrl.searchParams.has('error')) {
      destination = '/admin/login?error=config';
      const client = await createClient();
      destination = '/admin/login?error=oauth&stage=exchange';
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (!error && data.session) {
        destination = '/admin/login?error=oauth&stage=proof';
        try {
          await issueGoogleProof(client, data.session.provider_token ?? undefined);
          destination = '/admin';
        } catch (failure) {
          const steps: Record<string, string> = {
            'Invalid admin signing key': 'signing',
            'Missing Google token': 'token',
            'Invalid session': 'session',
            'Google identity mismatch': 'identity',
            'Google verification failed': 'verification',
          };
          const message = failure instanceof Error ? failure.message : '';
          const step = Object.hasOwn(steps, message) ? steps[message] : 'proof';
          destination = '/admin/login?error=' + step;
          await client.auth.signOut({ scope: 'local' });
        }
      }
    }
  } catch { /* fail closed; never log OAuth tokens or codes */ }
  const response = new NextResponse(null, {status: 303, headers: { Location: destination }});
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
