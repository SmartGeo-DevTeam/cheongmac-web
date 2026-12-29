import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { isMember, memberPath, returnCookie } from '@/app/_lib/auth/member';
import { memberClient } from '@/app/_lib/auth/member.server';

export async function GET(request: NextRequest) {
  const jar = await cookies();
  const target = jar.get(returnCookie)?.value;
  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  let path = '/signin?error=oauth&callbackURL=' + encodeURIComponent(memberPath(target));
  if (target && code && !params.has('error')) {
    try {
      const client = await memberClient();
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      if (!error && data.session) {
        if (isMember(data.user)) path = memberPath(target);
        else await client.auth.signOut({ scope: 'local' });
      }
    } catch { /* Never log the authorization code. */ }
  }
  jar.delete({ name: returnCookie, path: '/signin' });
  const response = new NextResponse(null, { status: 303 });
  response.headers.set('Location', path);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
