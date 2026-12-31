import { Hospital, GraduationCap, MessagesSquare, Newspaper, MapPin, LayoutDashboard, Users, House, History, Database } from 'lucide-react';
export const adminNav = [
  { title: '대시보드', href: '/admin', icon: LayoutDashboard },
  { title: '공통 데이터', icon: Database, superOnly: false, children: [{ title: '병원 정보', href: '/admin/common/hospital-info' }, { title: '메뉴', href: '/admin/common/specialties' },  { title: '진료분야', href: '/admin/common/medical-specialties' }, { title: '비급여진료비', href: '/admin/common/non-covered-fees' }, ] },
  { title: '병원 소개', icon: Hospital, superOnly: false, children: [
    {title:'연혁',href:'/admin/common/history'},
    {title:'사회공헌',href:'/admin/common/social'},
    { title: '의료진', href: '/admin/common/doctors' },
    { title:'학술·외부 활동', href:'/admin/common/activities' },
    { title: '층별 및 시설 안내', href: '/admin/common/facilities' },
    { title: '첨단 의료 장비', href: '/admin/common/equipment' },
  ] },
  { title: '교육·연구', icon: GraduationCap, superOnly: false, children: [
    {title:'학술교류',href:'/admin/common/collaboration'},
    {title:'학회활동',href:'/admin/common/conferences'},
  ] },
  { title: '소통공간', icon: MessagesSquare, superOnly: false, children: [
    { title: '치료 사례', href: '/admin/common/patient-reviews' },
    { title: '의학상담', href: '/admin/common/consultation' },
    { title: '고객의 소리', href: '/admin/common/feedback' },
  ] },
  { title: '병원소식', icon: Newspaper, superOnly: false, children: [
    {title:'언론사',href:'/admin/common/press'},
    {title:'청맥 소식',href:'/admin/common/news'},
  ] },
  { title: '이용안내', icon: MapPin, superOnly: false, children: [
    {title:'의료협약병원',href:'/admin/common/partners'},
  ] },
  { title: '메인 페이지', icon: House, superOnly: false, children: [{ title: '메인 슬라이드', href: '/admin/home/slides' }, { title: '팝업 배너', href: '/admin/home/popups' }, { title: '진료분야', href: '/admin/home/specialties' }, { title: '치료 후기', href: '/admin/home/reviews' }, { title: '띠배너', href: '/admin/home/strip-banners' }] },
  { title: '사용자', icon: Users, superOnly: true, children: [
    { title: '관리자 계정', href: '/admin/members/admins' },
  ] },
] as const;
export const auditNav = [
  { title: '작업 히스토리', href: '/admin/audit-logs', icon: History, superOnly: true },
] as const;
