import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd(), true);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
try {
  if (!url || !key?.startsWith('sb_publishable_')) throw new Error('Missing URL or publishable key');
  const endpoint = new URL('/auth/v1/settings', url);
  if (endpoint.protocol !== 'https:') throw new Error('HTTPS required');
  const response = await fetch(endpoint, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Auth endpoint HTTP ${response.status}`);
  await response.json();
  console.log('Supabase Auth endpoint: OK (not a database or login test)');
} catch (error) {
  console.error('Supabase check failed:', error.message);
  process.exitCode = 1;
}
