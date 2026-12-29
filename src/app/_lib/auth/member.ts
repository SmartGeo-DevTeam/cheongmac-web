import type { User } from '@supabase/supabase-js';

export const memberCookie = {
  name: 'cm-member',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
} as const;
export const returnCookie = 'cm-member-return';
export function memberPath(value: unknown) {
  return typeof value === 'string' && value.length < 512 &&
    /^\/(?!admin(?:\/|$)|api(?:\/|$)|signin(?:\/|$))(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)?$/.test(value)
    ? value : '/';
}
export function isMember(user: User | null) {
  return !!user && !user.is_anonymous && !!user.identities?.some(
    ({ provider }) => ['google', 'kakao', 'custom:naver'].includes(provider),
  );
}
