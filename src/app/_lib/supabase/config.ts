export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error('Supabase public configuration is missing.');
  }
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !key.startsWith('sb_publishable_')) {
    throw new Error('Invalid Supabase public configuration.');
  }
  return { url, key };
}
