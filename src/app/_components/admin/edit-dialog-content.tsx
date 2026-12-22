import type { ComponentProps } from 'react';
import { DialogContent } from '@/app/_components/shadcn/dialog';
import { cn } from '@/app/_lib/shadcn/utils';
export default function AdminEditDialogContent({className,...props}: ComponentProps<typeof DialogContent>) {
 return <DialogContent {...props} className={cn('max-h-[90vh] overflow-y-auto gap-9',className)}/>;
}
