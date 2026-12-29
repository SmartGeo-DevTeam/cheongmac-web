'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/app/_components/shadcn/button';
import { Spinner } from '@/app/_components/shadcn/spinner';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogCancel,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTrigger,
} from '@/app/_components/shadcn/alert-dialog';
export default function DeleteItem({label,onDelete,blocked}:{label:string;onDelete:()=>Promise<{ok:boolean;message?:string}>;blocked?:string}){
  const router = useRouter();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      const result = await onDelete();
      if (result.ok) toast.success('삭제했습니다.');
      else toast.error(result.message??'삭제하지 못했습니다.');
      setOpen(false);
      router.refresh();
    } catch {
      toast.error('목록을 새로고침해 삭제 결과를 확인해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        if (!busy) setOpen(v);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="ml-2 text-cm-destructive"
          disabled={!!blocked || busy}
          title={blocked||'삭제'}
        >
          삭제
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>이 항목을 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription className="max-h-48 overflow-auto break-all">
            {label}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>취소</AlertDialogCancel>
          <Button variant="destructive" onClick={remove} disabled={busy || !!blocked}>
            {busy && <Spinner />}삭제
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
