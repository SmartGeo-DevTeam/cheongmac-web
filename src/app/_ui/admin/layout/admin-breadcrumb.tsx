'use client';
import { usePathname } from 'next/navigation';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbPage, BreadcrumbSeparator } from '@/app/_components/shadcn/breadcrumb';
import { adminNav } from '@/app/_data/admin/admin-nav';
export default function AdminBreadcrumb() {
  const path = usePathname();
  const group = adminNav[1];
  const child = group.children.find(item => item.href === path);
  return <Breadcrumb><BreadcrumbList>{child ? <><BreadcrumbItem>{group.title}</BreadcrumbItem><BreadcrumbSeparator/><BreadcrumbItem><BreadcrumbPage>{child.title}</BreadcrumbPage></BreadcrumbItem></> : <BreadcrumbItem><BreadcrumbPage>대시보드</BreadcrumbPage></BreadcrumbItem>}</BreadcrumbList></Breadcrumb>;
}
