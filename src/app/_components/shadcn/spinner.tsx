import { Loader2Icon } from 'lucide-react';
import { cn } from '@/app/_lib/shadcn/utils';
import type { ComponentProps } from 'react';
export function Spinner({className,...props}:ComponentProps<'svg'>){return <Loader2Icon role="status" aria-label="로딩 중" className={cn('size-4 animate-spin',className)} {...props}/>;}
