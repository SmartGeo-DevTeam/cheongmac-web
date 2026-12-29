'use client';

import { useFormStatus } from 'react-dom';
import type { ReactNode } from 'react';
import { Button } from '@/app/_components/shadcn/button';
import { Spinner } from '@/app/_components/shadcn/spinner';

export default function LoginPendingButton({ provider, children, className }: {
  provider: string;
  children: ReactNode;
  className: string;
}) {
  const { pending, data } = useFormStatus();
  const busy = pending && data?.get('provider') === provider;
  return (
    <Button type="submit" name="provider" value={provider} disabled={pending} aria-busy={busy}
      variant="ghost"
      className={`relative h-14 w-full cursor-pointer rounded-xl text-[16px] font-semibold focus-visible:ring-teal-700 ${className}`}>
      {busy ? <><Spinner />연결 중…</> : children}
    </Button>
  );
}
