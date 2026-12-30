'use client';
import { usePathname } from 'next/navigation';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbPage, BreadcrumbSeparator } from '@/app/_components/shadcn/breadcrumb';
import { adminNav } from '@/app/_data/admin/admin-nav';
export default function AdminBreadcrumb() {
  const path = usePathname();
  const group = adminNav.find(item => 'children' in item && item.children.some(child => child.href === path || path.startsWith(child.href + "/")));
  const child = group && 'children' in group ? group.children.find(item => item.href === path || path.startsWith(item.href + "/")) : undefined;
  return <Breadcrumb><BreadcrumbList>{child && group ? <><BreadcrumbItem>{group.title}</BreadcrumbItem><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>{child.title}</BreadcrumbPage></BreadcrumbItem></> : <BreadcrumbItem><BreadcrumbPage>{path === '/admin/audit-logs' ? '작업 히스토리' : '대시보드'}</BreadcrumbPage></BreadcrumbItem>}</BreadcrumbList></Breadcrumb>;
}
