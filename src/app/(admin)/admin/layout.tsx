import type { Metadata } from 'next';
import '@/app/admin.css';

export const metadata: Metadata = {
  title: '청맥병원 관리자',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="admin-scope">{children}</div>;
}
