'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { Collapsible } from 'radix-ui';
import { adminNav, auditNav } from '@/app/_data/admin/admin-nav';
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, useSidebar } from '@/app/_components/shadcn/sidebar';
export function AdminNavigation({ superAdmin }: { superAdmin: boolean }) {
  const path = usePathname();
  const { state, setOpen, isMobile, setOpenMobile } = useSidebar();
  return <><SidebarGroup><SidebarGroupLabel>관리</SidebarGroupLabel><SidebarMenu>
    {adminNav.map(item => {
      const Icon = item.icon;
      if ('superOnly' in item && item.superOnly && !superAdmin) return null;
      if ('children' in item) {
        if (item.superOnly && !superAdmin) return null;
        return <Collapsible.Root key={item.title} asChild defaultOpen className="group/nav"><SidebarMenuItem>
          <Collapsible.Trigger asChild><SidebarMenuButton className="bg-gray-50! font-medium hover:bg-gray-100! data-[state=open]:hover:bg-gray-100!" tooltip={item.title} onClick={event => { if (!isMobile && state === 'collapsed') { event.preventDefault(); setOpen(true); } }}><Icon/><span>{item.title}</span><ChevronDown className="ml-auto transition-transform group-data-[state=closed]/nav:-rotate-90"/></SidebarMenuButton></Collapsible.Trigger>
          <Collapsible.Content><SidebarMenuSub>{item.children.map(child => <SidebarMenuSubItem key={child.href}><SidebarMenuSubButton asChild className="data-[active=true]:bg-black! data-[active=true]:text-white! data-[active=true]:font-semibold!" isActive={path === child.href || path.startsWith(child.href+"/")}><Link href={child.href} onClick={() => { if (isMobile) setOpenMobile(false); }}>{child.title}</Link></SidebarMenuSubButton></SidebarMenuSubItem>)}</SidebarMenuSub></Collapsible.Content>
        </SidebarMenuItem></Collapsible.Root>;
      }
      return <SidebarMenuItem key={item.href}><SidebarMenuButton asChild className="data-[active=true]:bg-black! data-[active=true]:text-white! data-[active=true]:font-semibold!" isActive={path === item.href} tooltip={item.title}><Link href={item.href} onClick={() => { if (isMobile) setOpenMobile(false); }}><Icon/><span>{item.title}</span></Link></SidebarMenuButton></SidebarMenuItem>;
    })}
  </SidebarMenu></SidebarGroup>{superAdmin && <SidebarGroup><SidebarGroupLabel>감사 및 기록</SidebarGroupLabel><SidebarMenu>{auditNav.map(item => <SidebarMenuItem key={item.href}><SidebarMenuButton asChild className="data-[active=true]:bg-black! data-[active=true]:text-white! data-[active=true]:font-semibold!" isActive={path === item.href} tooltip={item.title}><Link href={item.href} onClick={() => { if (isMobile) setOpenMobile(false); }}><item.icon/><span>{item.title}</span></Link></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></SidebarGroup>}</>;
}
