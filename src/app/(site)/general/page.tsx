import { getNavigationHref } from '@/app/_lib/navigation/navigation-tree';
import { getSiteNavigation } from '@/app/_lib/navigation/navigation.server';
import { notFound, redirect } from 'next/navigation';

export default async function GeneralPage() {
  const nav = (await getSiteNavigation()).find((item) => item.id === 'general');
  if (!nav) notFound();

  const href = getNavigationHref(nav);
  if (href === '/general') notFound();
  redirect(href);
}
