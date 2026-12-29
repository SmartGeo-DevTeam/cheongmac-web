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
import { deleteCommon } from '@/app/_lib/admin/common/doctors/actions';
export default function DeleteDoctorItem({
  kind,
  row,
  label,
  count,
}: {
  kind: 'position' | 'career' | 'qualification' | 'presentation' | 'activity_type' | 'activity_place';
  row: { id: string; updated_at: string };
  label: string;
  count: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      const result = await deleteCommon(kind, row.id, row.updated_at);
      if (result.ok) toast.success('삭제했습니다.');
      else toast.error(result.message);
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
          disabled={!!count || busy}
          title={
            count
              ? kind.startsWith('activity_')
                ? '활동 이력 연결을 먼저 해제해 주세요.'
                : '의료진 연결을 먼저 해제해 주세요.'
              : '삭제'
          }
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
          <Button variant="destructive" onClick={remove} disabled={busy || !!count}>
            {busy && <Spinner />}삭제
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
