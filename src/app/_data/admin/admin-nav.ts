import { LayoutDashboard, Users, House, History } from 'lucide-react';
export const adminNav = [
  { title: '대시보드', href: '/admin', icon: LayoutDashboard },
  { title: '회원 관리', icon: Users, superOnly: true, children: [
    { title: '관리자 계정', href: '/admin/members/admins' },
    { title: '사용자 계정', href: '/admin/members/users' },
  ] },
  { title: '메인페이지', icon: House, superOnly: false, children: [{ title: '팝업 배너', href: '/admin/home/popups' }, { title: '메인 슬라이드', href: '/admin/home/slides' }] },
] as const;
export const auditNav = [
  { title: '변경 히스토리', href: '/admin/audit-logs', icon: History, superOnly: true },
] as const;
