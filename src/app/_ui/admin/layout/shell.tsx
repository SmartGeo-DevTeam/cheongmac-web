import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronsUpDown } from 'lucide-react';
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarRail, SidebarInset, SidebarTrigger } from '@/app/_components/shadcn/sidebar';
import { Avatar, AvatarFallback } from '@/app/_components/shadcn/avatar';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator } from '@/app/_components/shadcn/dropdown-menu';
import { AdminNavigation } from './navigation';
import AdminBreadcrumb from './admin-breadcrumb';
import { Separator } from '@/app/_components/shadcn/separator';
import AdminLogoutItem from './logout-item';
import type { AdminIdentity } from '@/app/_lib/auth/admin-authorization.server';

export default function AdminShell({ admin, children }: { admin: AdminIdentity; children: ReactNode }) {
  const role = admin.role === 'super_admin' ? '최고 관리자' : '관리자';
  return <SidebarProvider>
    <Sidebar collapsible="icon">
      <SidebarHeader><SidebarMenu><SidebarMenuItem><SidebarMenuButton size="lg" asChild><Link href="/admin"><div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-cm-sidebar-primary text-cm-sidebar-primary-foreground">C</div><div className="grid flex-1 text-left text-sm leading-tight"><span className="truncate font-medium">CHEONGMAC</span><span className="truncate text-xs">관리자</span></div></Link></SidebarMenuButton></SidebarMenuItem></SidebarMenu></SidebarHeader>
      <SidebarContent><AdminNavigation superAdmin={admin.role === 'super_admin'} /></SidebarContent>
      <SidebarFooter><SidebarMenu><SidebarMenuItem><DropdownMenu><DropdownMenuTrigger asChild><SidebarMenuButton size="lg" className="data-[state=open]:bg-cm-sidebar-accent data-[state=open]:text-cm-sidebar-accent-foreground"><Avatar className="h-8 w-8 rounded-lg"><AvatarFallback className="rounded-lg">{admin.email?.slice(0, 2).toUpperCase() || 'AD'}</AvatarFallback></Avatar><div className="grid flex-1 text-left text-sm leading-tight"><span className="truncate font-medium">{role}</span><span className="truncate text-xs">{admin.email}</span></div><ChevronsUpDown className="ml-auto size-4" /></SidebarMenuButton></DropdownMenuTrigger><DropdownMenuContent align="end" side="top" className="min-w-56 rounded-lg"><DropdownMenuLabel><div className="grid gap-1"><span>{role}</span><span className="break-all text-xs font-normal">{admin.email}</span></div></DropdownMenuLabel><DropdownMenuSeparator/><AdminLogoutItem /></DropdownMenuContent></DropdownMenu></SidebarMenuItem></SidebarMenu></SidebarFooter>
      <SidebarRail />
    </Sidebar>
    <SidebarInset className="min-h-dvh bg-cm-background"><header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"><div className="flex items-center gap-2 px-4"><SidebarTrigger className="-ml-1"/><Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4"/><AdminBreadcrumb /></div></header><div className="relative flex flex-1 flex-col gap-4 p-4 pt-0">{children}</div></SidebarInset>
  </SidebarProvider>;
}
