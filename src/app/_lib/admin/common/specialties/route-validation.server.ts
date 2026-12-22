import 'server-only';

export const SPECIALTY_PATH = /^\/(about|vascular|general|academics|community|guide)(\/[a-z0-9]+(?:-[a-z0-9]+)*){0,2}$/;
export type RouteValidation = { ok: boolean; message?: string };

/** Probe only public specialty pages on the configured, trusted application origin. */
export async function validateSpecialtyRoute(path: string): Promise<RouteValidation> {
  if (!SPECIALTY_PATH.test(path)) return { ok: false, message: '이동 경로 형식을 확인해 주세요.' };
  try {
    const origin = new URL(process.env.ADMIN_APP_ORIGIN ?? '');
    if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Invalid origin');
    const response = await fetch(new URL(path, origin), {
      method: 'GET', cache: 'no-store', redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: { Accept: 'text/html', 'User-Agent': 'Googlebot' },
    });
    if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) {
      await response.body?.cancel();
      return { ok: false, message: `정상 페이지가 아닙니다. (HTTP ${response.status})` };
    }
    const html = await response.text();
    if (!html.trim() || /<meta\b[^>]*name=["']next-error["']/i.test(html) || /NEXT_HTTP_ERROR_FALLBACK;(?:404|403|401)|NEXT_REDIRECT;/.test(html) || /<meta\b[^>]*http-equiv=["']refresh["']/i.test(html)) {
      return { ok: false, message: '페이지 오류 또는 이동 응답이 확인되었습니다.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: '페이지에 연결할 수 없습니다. 서버 상태를 확인해 주세요.' };
  }
}
