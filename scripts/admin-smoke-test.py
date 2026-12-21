#!/usr/bin/env python3
import urllib.request, urllib.error
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
base='http://localhost:3000'
for path, expected, location in [('/admin', {307,308}, '/admin/login'),('/admin/login',{200},None),('/admin/forbidden',{200},None),('/admin/callback?error=access_denied',{303},'/admin/login?error=oauth'),('/admin/callback?code=invalid-test-code',{303},'/admin/login?error=oauth'),('/',{200},None)]:
    try: response=opener.open(base+path,timeout=20)
    except urllib.error.HTTPError as e: response=e
    with response:
        status=response.code
        target=response.headers.get('Location','')
        cache=response.headers.get('Cache-Control','')
        assert status in expected, f'{path}: unexpected HTTP {status}'
        if location: assert target in (location,base+location), f'{path}: unexpected redirect'
        if path.startswith('/admin'): assert 'no-store' in cache.lower(), f'{path}: missing no-store'
        print(f'PASS {path}: HTTP {status}')
print('Anonymous HTTP checks passed. Authenticated and DB checks remain manual.')
