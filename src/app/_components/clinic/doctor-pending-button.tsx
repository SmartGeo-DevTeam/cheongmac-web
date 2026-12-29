"use client";
import { toast } from 'sonner';
import type { ReactNode } from 'react';
export default function DoctorPendingButton({ children, className }: { children: ReactNode; className?: string }) {
  return <button type="button" className={className} onClick={() => toast.info('준비 중입니다.')}>{children}</button>;
}
