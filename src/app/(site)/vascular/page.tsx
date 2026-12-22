import { getNavigationHref } from '@/app/_lib/navigation/navigation-tree';
import { getSiteNavigation } from '@/app/_lib/navigation/navigation.server';
import { notFound, redirect } from 'next/navigation';

export default async function VascularPage() {
  const nav = (await getSiteNavigation()).find((item) => item.id === 'vascular');
  if (!nav) notFound();

  const href = getNavigationHref(nav);
  if (href === '/vascular') notFound();
  redirect(href);
}
