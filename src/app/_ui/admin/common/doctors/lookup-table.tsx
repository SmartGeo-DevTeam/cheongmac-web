'use client';
import DeleteDoctorItem from '@/app/_components/admin/delete-doctor-item';
import PositionBadge, { themes } from './position-badge';
import { Spinner } from '@/app/_components/shadcn/spinner';
import RelatedActivityTable from './related-activity-table';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Badge } from '@/app/_components/shadcn/badge';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Label } from '@/app/_components/shadcn/label';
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
  DialogTrigger,
  DialogClose,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/app/_components/shadcn/dialog';
import { Pagination, PaginationContent, PaginationItem } from '@/app/_components/shadcn/pagination';
import AdminEditDialogContent from '@/app/_components/admin/edit-dialog-content';
import AdminEditForm, { AdminSaveButton } from '@/app/_components/admin/edit-form';
import { saveDoctorLookup } from '@/app/_lib/admin/common/doctors/actions';
import type { DoctorLookup, DoctorLookupKind } from '@/app/_types/admin/doctor-lookup';
export default function LookupTable({
  kind,
  rows,
  directory = [],
  activities = [],
}: {
  activities?: import('@/app/_types/clinic/presentation').ManagedPresentation[];
  directory?: import('@/app/_types/clinic/presentation').RelatedDoctor[];
  kind: DoctorLookupKind;
  rows: DoctorLookup[];
}) {
  const label = {
    position: '직책',
    qualification: '전문의 자격',
    activity_type: '활동 유형',
    activity_place: '활동 장소',
  }[kind];
  const activity = kind === 'activity_type' || kind === 'activity_place';
  const linked = (id: string) =>
    activities.filter((r) => (kind === 'activity_type' ? r.activity_type_id : r.activity_place_id) === id);
  const count = (id: string) => (activity ? linked(id).length : related(id).length);

  const router = useRouter();
  const [q, setQ] = useState(''),
    [page, setPage] = useState(1),
    [edit, setEdit] = useState<DoctorLookup | null | undefined>(undefined),
    [busy, setBusy] = useState(false);
  const [color, setColor] = useState('#2563eb');
  const related = (id: string) =>
    directory.filter((d) => (kind === 'position' ? d.positionId === id : d.qualificationIds.includes(id)));
  const filtered = rows.filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const last = Math.max(1, Math.ceil(filtered.length / 100)),
    current = Math.min(page, last);
  function open(row: DoctorLookup | null) {
    setColor(row?.color ?? '#2563eb');
    setEdit(row);
  }
  async function submit(form: FormData) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await saveDoctorLookup(form);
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
      <div className="flex items-center gap-2 py-4">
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
                label,
                activity ? '관련 활동 수' : '관련 의료진 수',
                activity ? '관련 활동' : '관련 의료진',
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
              <TableRow key={r.id} className="bg-white">
                <TableCell>{(current - 1) * 100 + i + 1}.</TableCell>
                <TableCell>
                  {kind === 'activity_place' ? (
                    <div className="max-w-sm whitespace-normal break-words">{r.name}</div>
                  ) : (
                    <PositionBadge color={r.color} name={r.name} />
                  )}
                </TableCell>
                <TableCell>
                  {count(r.id)}
                  {activity ? '건' : '명'}
                </TableCell>
                <TableCell>
                  {kind === 'activity_type' ? (
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button type="button" size="sm" variant="outline" disabled={!count(r.id)}>
                          관련 활동 보기
                        </Button>
                      </DialogTrigger>
                      <AdminEditDialogContent className="gap-4 sm:max-w-5xl">
                        <DialogHeader>
                          <DialogTitle className="break-words">{r.name} 관련 활동</DialogTitle>
                          <DialogDescription>
                            총 {count(r.id)}건 · 열 제목을 눌러 정렬할 수 있습니다.
                          </DialogDescription>
                        </DialogHeader>
                        <RelatedActivityTable rows={linked(r.id)} directory={directory} label={r.name} />
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button variant="outline" type="button">
                              닫기
                            </Button>
                          </DialogClose>
                        </DialogFooter>
                      </AdminEditDialogContent>
                    </Dialog>
                  ) : activity ? (
                    <div className="max-w-sm whitespace-normal break-words">
                      {linked(r.id)
                        .slice(0, 2)
                        .map((p) => (
                          <p key={p.id} className="line-clamp-1">
                            {p.title}
                          </p>
                        ))}
                      {!count(r.id) ? '-' : count(r.id) > 2 ? '외 ' + (count(r.id) - 2) + '건' : ''}
                    </div>
                  ) : (
                    related(r.id)
                      .map((d) => d.name)
                      .join(', ') || '-'
                  )}
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => open(r)} disabled={busy}>
                    수정
                  </Button>
                  <DeleteDoctorItem kind={kind} row={r} count={count(r.id)} label={r.name} />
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
              {activity
                ? '수정 내용은 연결된 모든 활동 이력에 반영됩니다.'
                : '수정 내용은 연결된 모든 의료진에게 반영됩니다.'}{' '}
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
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={edit?.id ?? ''} />
            <input type="hidden" name="updated_at" value={edit?.updated_at ?? ''} />
            <div className="grid gap-2">
              <Label htmlFor={`${kind}-name`}>{label}</Label>
              <Input
                id={`${kind}-name`}
                name="name"
                defaultValue={edit?.name ?? ''}
                required
                maxLength={kind === 'activity_place' ? 2000 : 120}
                readOnly={busy}
              />
            </div>
            <input type="hidden" name="color" value={color} />
            {kind !== 'activity_place' && (
              <div className="grid gap-2">
                <Label>{label} 색상</Label>
                <div className="flex flex-wrap gap-2">
                  {themes.map(([variant, hex, name]) => (
                    <Button
                      type="button"
                      key={variant}
                      aria-pressed={color === hex}
                      disabled={busy}
                      variant="outline"
                      className={color === hex ? 'ring-2 ring-cm-ring' : ''}
                      onClick={() => setColor(hex)}
                    >
                      <Badge variant={variant}>{name}</Badge>
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <DialogFooter>
              <AdminSaveButton disabled={busy || !/^#[0-9a-f]{6}$/i.test(color)}>
                {busy && <Spinner />}저장
              </AdminSaveButton>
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
