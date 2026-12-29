import 'server-only';
import { medicalFields } from './medical-fields';
import { cache } from 'react';
import { connection } from 'next/server';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';
import type { NavigationItem } from '@/app/_types/site/navigation';

type MenuRow = { id: string; code: string; parent_id: string | null; name: string; href: string; navigation_order: number };

/** Only public menu fields leave the server; one query per render request. */
export const getSiteNavigation = cache(async (): Promise<NavigationItem[]> => {
  await connection();
  try {
    const { data, error } = await createMemberClient().from('specialties')
      .select('id,code,parent_id,name,href,navigation_order')
      .eq('is_active', true).eq('is_published', true).eq('show_in_navigation', true)
      .order('navigation_order').order('id');
    if (error) throw error;
    const groups = new Map<string | null, MenuRow[]>();
    for (const row of (data ?? []) as MenuRow[]) {
      if (!/^\/(about|vascular|general|academics|community|guide)(\/[a-z0-9]+(?:-[a-z0-9]+)*){0,2}$/.test(row.href)) continue;
      const siblings = groups.get(row.parent_id) ?? [];
      siblings.push(row);
      groups.set(row.parent_id, siblings);
    }
    function build(parent: string | null, depth: number): NavigationItem[] {
      if (depth > 3) return [];
      return (groups.get(parent) ?? []).flatMap(row => {
        const children = build(row.id, depth + 1);
        // Root groups link to their first visible child, never to a redirect loop.
        if (depth === 1 && !children.length && ['/vascular', '/general'].includes(row.href)) return [];
        return [{ id: row.code, title: row.name, href: row.href,
          isPublished: depth !== 1 || children.length === 0,
          ...(children.length ? { children } : {}) }];
      });
    }
    return build(null, 1);
  } catch {
    console.error('Public navigation query failed');
    return [];
  }
});

export const getMedicalFields = cache(async () => medicalFields(await getSiteNavigation()));
