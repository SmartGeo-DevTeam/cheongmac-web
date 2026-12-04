import { ReactNode } from 'react';
import Inner from '../common/inner';

export default function Body({ children }: { children: ReactNode }): ReactNode {
  return (
    <Inner>
      <div className="pt-10 break-keep">{children}</div>
    </Inner>
  );
}
