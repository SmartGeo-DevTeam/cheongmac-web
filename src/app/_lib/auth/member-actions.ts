'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { memberClient, memberOrigin } from './member.server';
import { memberCookie, memberPath, returnCookie } from './member';

export async function startLogin(form: FormData) {
  const provider = form.get('provider');
  if (provider !== 'google' && provider !== 'kakao' && provider !== 'custom:naver')
    redirect('/signin?error=provider');
  let destination = '/signin?error=config';
  try {
    const client = await memberClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: memberOrigin((await headers()).get('origin')) + '/signin/callback',
        skipBrowserRedirect: true,
        ...(provider === 'custom:naver' ? { scopes: 'openid' } : {}),
      },
    });
    if (!error && data.url) {
      const jar = await cookies();
      jar.set(returnCookie, memberPath(form.get('callbackURL')), {
        path: '/signin', sameSite: 'lax', httpOnly: true, secure: memberCookie.secure, maxAge: 600,
      });
      destination = data.url;
    }
  } catch { /* Do not log OAuth credentials. */ }
  redirect(destination);
}

export async function logoutMember() {
  let failed = false;
  try {
    const client = await memberClient();
    const { error } = await client.auth.signOut({ scope: 'local' });
    failed = !!error;
  } catch { failed = true; }
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (name === memberCookie.name || name.startsWith("cm-member.") || name.startsWith("cm-member-")) jar.delete(name);
  }
  jar.delete({ name: returnCookie, path: '/signin' });
  redirect(failed ? '/signin?error=logout' : '/signin');
}
