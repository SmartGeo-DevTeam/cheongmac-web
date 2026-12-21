# STEP 05 — Google OAuth

Google Cloud: Web application OAuth client, authorized redirect URI = exact Supabase Auth callback (https://PROJECT_REF.supabase.co/auth/v1/callback). Configure audience and test users. Supabase Auth Google provider: client ID and secret, enable provider; URL Configuration: Site URL and exact http://localhost:3000/admin/callback redirect. Disable unused email/password and other providers until implemented; keep signup enabled for OAuth. Never commit secrets.

Local .env: ADMIN_APP_ORIGIN=http://localhost:3000 and ADMIN_SESSION_SIGNING_KEY=<openssl rand -hex 32 output>. Production requires HTTPS origin and separate key. For local production build smoke test use npm run dev for OAuth; localhost HTTP is intentionally rejected in NODE_ENV=production.

SSR SDK uses PKCE by default. Callback exchanges code and verifies Google userinfo subject against verified Supabase user identity, then signs an 8-hour HttpOnly proof bound to verified user and session ID. No provider token is put in the proof; SDK session cookies may contain provider tokens, so never log cookies. Proof does not grant admin role. Logout clears proof and signs out local Supabase session. Login page is dynamic; proxy refresh and protected boundary authorization are STEP 06. No automatic redirect to protected dashboard. Existing site untouched.

After first Google login, inspect Authentication > Users, confirm email and Google identity, copy UUID into supabase/manual/01-bootstrap-super-admin.sql and execute once. Verify active super_admin and audit INSERT. Do not grant by email alone. Test cancel, logout, invalid callback, direct /admin access, non-admin login and session refresh before deployment. MFA remains required before production. Naver provider integration is not implemented.
