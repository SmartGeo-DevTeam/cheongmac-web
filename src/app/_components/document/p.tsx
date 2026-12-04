import { cn } from '@/app/_utils/cn';
import type { ComponentPropsWithRef } from 'react';

type PProps = ComponentPropsWithRef<'p'> & {
  muted?: boolean;
  bold?: boolean;
};

export default function P({
  muted = false,
  bold = false,
  className,
  ...props
}: PProps) {
  return (
    <p
      className={cn(
        `text-[15px] leading-[150%] tracking-[-0.03em]`,
        `xl:text-pc-body-2`,
        muted ? 'text-gray-500' : 'text-gray-900',
        bold && 'font-bold',
        className,
      )}
      {...props}
    />
  );
}
