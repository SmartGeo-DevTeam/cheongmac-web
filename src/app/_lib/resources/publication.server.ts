import 'server-only';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';

/** Explicit feature registry: add exact reference checks for future content types. */
export async function isRegisteredImage(path: string, publishedOnly: boolean): Promise<boolean> {
  const match = /^home\/slides\/(desktop|mobile)\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.exec(path);
  if (!match) return false;
  const column = match[1] === 'desktop' ? 'desktop_asset_path' : 'mobile_asset_path';
  let query = createMemberClient().from('home_hero_slides').select('id').eq(column, path);
  if (publishedOnly) query = query.eq('is_active', true);
  const { data, error } = await query.limit(1);
  if (error) throw new Error('Resource reference lookup failed');
  return Boolean(data?.length);
}
