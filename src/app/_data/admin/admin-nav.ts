import { LayoutDashboard, Users } from 'lucide-react';
export const adminNav = [
  { title: '대시보드', href: '/admin', icon: LayoutDashboard },
  { title: '회원 관리', icon: Users, superOnly: true, children: [
    { title: '관리자 계정', href: '/admin/members/admins' },
    { title: '사용자 계정', href: '/admin/members/users' },
  ] },
] as const;
