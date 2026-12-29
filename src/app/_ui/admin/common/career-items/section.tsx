'use client';
import DeleteDoctorItem from '@/app/_components/admin/delete-doctor-item';
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem,
} from '@/app/_components/shadcn/select';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Label } from '@/app/_components/shadcn/label';
import { Textarea } from '@/app/_components/shadcn/textarea';
import { Spinner } from '@/app/_components/shadcn/spinner';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/app/_components/shadcn/table';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/app/_components/shadcn/dialog';
import { Pagination, PaginationContent, PaginationItem } from '@/app/_components/shadcn/pagination';
import AdminEditDialogContent from '@/app/_components/admin/edit-dialog-content';
import AdminEditForm, { AdminSaveButton } from '@/app/_components/admin/edit-form';
import { saveCareerItem } from '@/app/_lib/admin/common/career-items/actions';
import { type ManagedCareerItem } from '@/app/_types/admin/career-item';
export default function CareerItems({
  rows,
  doctors = [],
}: {
  rows: ManagedCareerItem[];
  doctors?: import('@/app/_types/clinic/presentation').RelatedDoctor[];
}) {
  const label = '의료진 약력';
  const router = useRouter();
  const [q, setQ] = useState(''),
    [page, setPage] = useState(1),
    [edit, setEdit] = useState<ManagedCareerItem | null | undefined>(undefined),
    [busy, setBusy] = useState(false);
  const [doctorId, setDoctorId] = useState('all');
  const selected = doctors.some((d) => d.id === doctorId) ? doctorId : 'all';
  const collator = new Intl.Collator('ko-KR', { numeric: true, ignorePunctuation: true });
  const filtered = rows
    .filter(
      (r) =>
        (selected === 'all' || r.doctorIds.includes(selected)) &&
        r.content.toLowerCase().includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => collator.compare(a.content.trim(), b.content.trim()) || a.id.localeCompare(b.id));
  const last = Math.max(1, Math.ceil(filtered.length / 100)),
    current = Math.min(page, last);
  function open(row: ManagedCareerItem | null) {
    setEdit(row);
  }
  async function submit(form: FormData) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await saveCareerItem(form);
      if (!result.ok) {
        toast.error(result.message ?? '저장 실패');
        return;
      }
      toast.success('저장했습니다.');
      setEdit(undefined);
      router.refresh();
    } catch {
      toast.error('저장 결과를 확인하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 py-4">
        <Select
          value={selected}
          onValueChange={(v) => {
            setDoctorId(v);
            setPage(1);
          }}
        >
          <SelectTrigger size="sm" aria-label="관련 의료진" className="min-w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            {doctors.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-8 max-w-sm"
          aria-label={`${label} 검색`}
          placeholder={`${label} 검색...`}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setQ('');
            setDoctorId('all');
            setPage(1);
          }}
        >
          초기화
        </Button>
        <Button className="ml-auto" onClick={() => open(null)} disabled={busy}>
          등록
        </Button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {[
                'No.',
                '약력 내용',
                '관련 의료진 수',
                '관련 의료진',
                '관리',
                '생성 일시',
                '최종 편집 일시',
              ].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.slice((current - 1) * 100, current * 100).map((r, i) => (
              <TableRow key={r.id}>
                <TableCell>{(current - 1) * 100 + i + 1}.</TableCell>
                <TableCell>{r.content}</TableCell>
                <TableCell>{r.doctorCount}명</TableCell>
                <TableCell>
                  {doctors
                    .filter((d) => r.doctorIds.includes(d.id))
                    .map((d) => d.name)
                    .join(', ') || '-'}
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => open(r)} disabled={busy}>
                    수정
                  </Button>
                  <DeleteDoctorItem kind="career" row={r} count={r.doctorCount} label={r.content} />
                </TableCell>
                <TableCell>{formatDate(r.created_at)}</TableCell>
                <TableCell>{formatDate(r.updated_at)}</TableCell>
              </TableRow>
            ))}
            {!filtered.length && (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  등록된 항목이 없습니다.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-2 py-4">
        <span className="text-sm text-cm-muted-foreground">총 {filtered.length}건</span>
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <Button
                size="sm"
                variant="outline"
                disabled={current === 1}
                onClick={() => setPage(current - 1)}
              >
                이전
              </Button>
            </PaginationItem>
            {[...new Set([1, current - 1, current, current + 1, last].filter((n) => n >= 1 && n <= last))]
              .sort((a, b) => a - b)
              .map((n) => (
                <PaginationItem key={n}>
                  <Button
                    size="sm"
                    variant={n === current ? 'outline' : 'ghost'}
                    aria-current={n === current ? 'page' : undefined}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </Button>
                </PaginationItem>
              ))}
            <PaginationItem>
              <Button
                size="sm"
                variant="outline"
                disabled={current === last}
                onClick={() => setPage(current + 1)}
              >
                다음
              </Button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
      <Dialog
        open={edit !== undefined}
        onOpenChange={(v) => {
          if (!v && !busy) setEdit(undefined);
        }}
      >
        <AdminEditDialogContent>
          <DialogHeader>
            <DialogTitle>
              {label} {edit ? '수정' : '등록'}
            </DialogTitle>
            <DialogDescription>
              {edit
                ? `연결된 의료진 ${edit.doctorCount}명에게 변경 사항이 함께 반영됩니다.`
                : '등록한 약력은 모든 의료진에서 선택할 수 있습니다.'}
            </DialogDescription>
          </DialogHeader>
          <AdminEditForm
            key={edit?.id ?? 'new'}
            requireChange={!!edit}
            onSubmit={(e) => {
              e.preventDefault();
              void submit(new FormData(e.currentTarget));
            }}
          >
            <input type="hidden" name="id" value={edit?.id ?? ''} />
            <input type="hidden" name="updated_at" value={edit?.updated_at ?? ''} />
            <div className="grid gap-2">
              <Label htmlFor="career-content">약력 내용</Label>
              <Textarea
                id="career-content"
                name="content"
                defaultValue={edit?.content ?? ''}
                required
                maxLength={2000}
                readOnly={busy}
              />
            </div>
            <DialogFooter>
              <AdminSaveButton disabled={busy}>{busy && <Spinner />}저장</AdminSaveButton>
            </DialogFooter>
          </AdminEditForm>
        </AdminEditDialogContent>
      </Dialog>
    </div>
  );
}
const fmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'short',
  timeStyle: 'short',
});
function formatDate(value: string) {
  return fmt.format(new Date(value));
}
