import 'server-only';
import {popupEnabled} from '@/app/_lib/admin/home/popups/queries.server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { HomePopup } from '@/app/_types/admin/home-popup';
import type { HomeSlide } from '@/app/_types/admin/home-slide';
import type { CoverPopup, CoverSlide } from '@/app/_types/home/hero';

function safeLink(value: string | null) {
  return value && /^\/(?!\/)[^\\\s%]*$/.test(value) ? value : '/';
}
export async function getHomeHero(): Promise<{ popups: CoverPopup[]; slides: CoverSlide[] }> {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const client = createMemberClient();
  const [popupResult, slideResult, enabled] = await Promise.all([
    
    client.from('home_cover_popups').select('id,title,lines,background_color,icon,sort_order,link_url,starts_on,ends_on').eq('is_active', true).or(`and(starts_on.is.null,ends_on.is.null),and(starts_on.lte.${today},ends_on.gte.${today})`).order('sort_order').order('id').limit(3),
    client.from('home_hero_slides').select('id,title,title_highlight,description_lines,desktop_asset_path,mobile_asset_path,action_type,action_label,link_url,sort_order').eq('is_active', true).order('sort_order').order('id'),
    popupEnabled(),
  ]);
  if (popupResult.error) console.error('Home popup query failed');
  if (slideResult.error) console.error('Home slide query failed');
  const popups = ((popupResult.data ?? []) as HomePopup[]).map((p, i) => ({ id: p.id, title: p.title, lines: p.lines, backgroundColor: /^#[0-9a-f]{6}$/i.test(p.background_color) ? p.background_color : '#000000', icon: p.icon, desktopOrder: i, mobileOrder: i, linkUrl: safeLink(p.link_url) }));
  const slides = ((slideResult.data ?? []) as HomeSlide[]).filter(s => /^home\/slides\/desktop\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.test(s.desktop_asset_path) && /^home\/slides\/mobile\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.test(s.mobile_asset_path)).map(s => ({ id: s.id, title: s.title, titleHighlight: s.title_highlight, lines: s.description_lines, desktopUrl: '/api/resources/' + s.desktop_asset_path, mobileUrl: '/api/resources/' + s.mobile_asset_path, actionType: s.action_type, actionLabel: s.action_label, linkUrl: safeLink(s.link_url) }));
  return { popups:enabled?popups:[], slides };
}
