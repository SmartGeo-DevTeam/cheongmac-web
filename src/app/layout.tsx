import { suit } from '@/app/_lib/config/fonts';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '청맥병원',
  description: '혈관 중심의 전문 진료를 제공하는 청맥병원입니다.',
  other: { google: 'notranslate' },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ko"
      translate="no"
      suppressHydrationWarning
      className={`${suit.className} antialiased`}
    >
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
