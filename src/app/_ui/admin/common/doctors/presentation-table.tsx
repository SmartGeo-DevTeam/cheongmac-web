'use client';
import type { DateRange } from 'react-day-picker';
import DateRangePicker from '@/app/_components/admin/date-range-picker';
import { activityInRange } from '@/app/_lib/clinic/presentations';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Label } from '@/app/_components/shadcn/label';
import { Textarea } from '@/app/_components/shadcn/textarea';
import { Spinner } from '@/app/_components/shadcn/spinner';
import { Switch } from '@/app/_components/shadcn/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/_components/shadcn/select';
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
import DeleteDoctorItem from '@/app/_components/admin/delete-doctor-item';
import ImageFileField from '@/app/_components/admin/image-file-field';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import PositionBadge from './position-badge';
import type { DoctorLookup } from '@/app/_types/admin/doctor-lookup';
import { period, presentationLabel } from '@/app/_lib/clinic/presentations';
import type { ManagedPresentation as Row, RelatedDoctor } from '@/app/_types/clinic/presentation';
import { saveDoctorLookup } from '@/app/_lib/admin/common/doctors/actions';
import { Choices } from './relations-dialog';

const fmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'short',
  timeStyle: 'short',
});
export default function PresentationTable({
  rows,
  directory,
  types,
  places,
}: {
  rows: Row[];
  directory: RelatedDoctor[];
  types: DoctorLookup[];
  places: DoctorLookup[];
}) {
  const router = useRouter();
  const [addingPlace, setAddingPlace] = useState(false);
  const [addedPlaces, setAddedPlaces] = useState<DoctorLookup[]>([]);
  const placeOptions = [...places, ...addedPlaces.filter((t) => !places.some((p) => p.id === t.id))].sort(
    (a, b) => a.name.localeCompare(b.name, 'ko'),
  );
  const [range, setRange] = useState<DateRange>();
  const [query, setQuery] = useState(''),
    [doctor, setDoctor] = useState('all'),
    [place, setPlace] = useState(''),
    [unassigned, setUnassigned] = useState(false),
    [page, setPage] = useState(0);
  const [edit, setEdit] = useState<Row | null | undefined>(),
    [busy, setBusy] = useState(false);
  const [ids, setIds] = useState<string[]>([]),
    [category, setCategory] = useState(''),
    [remove, setRemove] = useState(false);
  const [start, setStart] = useState(''),
    [end, setEnd] = useState('');
  const names = (r: Row) =>
    directory
      .filter((d) => r.doctorIds.includes(d.id))
      .map((d) => d.name)
      .join(', ') || '미지정';
  const data = rows.filter(
    (p) =>
      activityInRange(p, range) &&
      (doctor === 'all' || p.doctorIds.includes(doctor)) &&
      (!unassigned || !p.doctorIds.length) &&
      [presentationLabel(p), p.location, names(p)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const last = Math.max(0, Math.ceil(data.length / 100) - 1),
    current = Math.min(last, page);
  function open(p: Row | null) {
    setIds(p?.doctorIds ?? []);
    setCategory(p?.activity_type_id ?? '');
    setAddedPlaces([]);
    setPlace(p?.activity_place_id ?? '');
    setStart(p?.start_date ?? '');
    setEnd(p?.end_date ?? '');
    setRemove(false);
    setEdit(p);
  }
  async function submit(form: FormData) {
    if (busy || addingPlace) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/doctor-presentations', { method: 'POST', body: form });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        toast.error(result.message || '저장하지 못했습니다.');
        return;
      }
      toast.success('저장했습니다.');
      setEdit(undefined);
      router.refresh();
    } catch {
      toast.error('저장 결과를 확인하지 못했습니다. 목록을 확인해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  const columns: ColumnDef<Row>[] = [
    { header: 'No.', cell: ({ row }) => row.index + 1 },
    {
      header: '이미지',
      cell: ({ row }) => <AdminImageThumbnail label="" path={row.original.image_path} className="size-12" />,
    },
    { header: '일자', cell: ({ row }) => period(row.original) },
    {
      header: '활동 유형',
      cell: ({ row }) =>
        row.original.category ? (
          <PositionBadge
            color={types.find((t) => t.id === row.original.activity_type_id)?.color}
            name={row.original.category}
          />
        ) : (
          '-'
        ),
    },
    {
      header: '제목 및 내용',
      cell: ({ row }) => (
        <div className="min-w-60 max-w-md whitespace-normal break-words">
          <p className="font-medium">{row.original.title}</p>
          <p className="line-clamp-2 text-xs text-cm-muted-foreground">{row.original.subject}</p>
        </div>
      ),
    },
    {
      header: '활동 장소',
      cell: ({ row }) => <div className="max-w-48 whitespace-normal">{row.original.location || '-'}</div>,
    },
    { header: '관련 의료진 수', cell: ({ row }) => row.original.doctorIds.length + '명' },
    { header: '관련 의료진', cell: ({ row }) => names(row.original) },
    {
      header: '관리',
      cell: ({ row }) => (
        <>
          <Button size="sm" variant="outline" onClick={() => open(row.original)}>
            수정
          </Button>
          <DeleteDoctorItem
            kind="presentation"
            row={row.original}
            label={presentationLabel(row.original)}
            count={row.original.doctorIds.length}
          />
        </>
      ),
    },
    { header: '생성 일시', cell: ({ row }) => fmt.format(new Date(row.original.created_at)) },
    { header: '최종 편집 일시', cell: ({ row }) => fmt.format(new Date(row.original.updated_at)) },
  ];
  const table = useReactTable({
    data,
    columns,
    state: { pagination: { pageSize: 100, pageIndex: current } },
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 py-4">
        <div className="max-w-full overflow-x-auto">
          <DateRangePicker
            id="activity-date-range"
            value={range}
            onChange={(v) => {
              setRange(v);
              setPage(0);
            }}
            placeholder="기간 선택"
            clearLabel="기간 초기화"
            allowPast
          />
        </div>
        <Select
          value={doctor}
          onValueChange={(id) => {
            setDoctor(id);
            setUnassigned(false);
            setPage(0);
          }}
        >
          <SelectTrigger size="sm" aria-label="관련 의료진 필터" className="min-w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            {directory.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-8 max-w-sm"
          aria-label="활동 이력 검색"
          placeholder="제목, 내용, 의료진, 일자, 장소 검색"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
        <Button
          size="sm"
          aria-pressed={unassigned}
          variant={unassigned ? 'default' : 'outline'}
          onClick={() => {
            setDoctor('all');
            setUnassigned(!unassigned);
            setPage(0);
          }}
        >
          미지정 {rows.filter((r) => !r.doctorIds.length).length}건
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setRange(undefined);
            setQuery('');
            setDoctor('all');
            setUnassigned(false);
            setPage(0);
          }}
        >
          초기화
        </Button>
        <Button className="ml-auto" onClick={() => open(null)}>
          등록
        </Button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((g) => (
              <TableRow key={g.id}>
                {g.headers.map((h) => (
                  <TableHead key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((r) => (
              <TableRow key={r.original.id}>
                {r.getVisibleCells().map((c) => (
                  <TableCell key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
            {!data.length && (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  검색 결과가 없습니다.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between py-4">
        <span className="text-sm text-cm-muted-foreground">총 {data.length}건</span>
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <Button size="sm" variant="outline" disabled={!current} onClick={() => setPage(current - 1)}>
                이전
              </Button>
            </PaginationItem>
            {[...new Set([0, current - 1, current, current + 1, last])]
              .filter((i) => i >= 0 && i <= last)
              .sort((a, b) => a - b)
              .map((i) => (
                <PaginationItem key={i}>
                  <Button
                    variant={i === current ? 'outline' : 'ghost'}
                    size="sm"
                    aria-current={i === current ? 'page' : undefined}
                    onClick={() => setPage(i)}
                  >
                    {i + 1}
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
      {edit !== undefined && (
        <Dialog
          open
          onOpenChange={(v) => {
            if (!v && !busy && !addingPlace) setEdit(undefined);
          }}
        >
          <AdminEditDialogContent>
            <DialogHeader>
              <DialogTitle>활동 이력 {edit ? '수정' : '등록'}</DialogTitle>
              <DialogDescription>
                재직 의료진에 연결하면 해당 의료진의 상세 페이지에 공개됩니다. 유형과 장소는 각 탭에서 관리할
                수 있습니다.
              </DialogDescription>
            </DialogHeader>
            <AdminEditForm
              requireChange={!!edit}
              onSubmit={(e) => {
                e.preventDefault();
                void submit(new FormData(e.currentTarget));
              }}
            >
              <input type="hidden" name="id" value={edit?.id ?? ''} />
              <input type="hidden" name="updated_at" value={edit?.updated_at ?? ''} />
              <fieldset disabled={busy} className="grid min-w-0 gap-5">
                {edit?.image_path && (
                  <div className="flex items-center gap-2">
                    <Switch id="remove-pres" checked={remove} onCheckedChange={setRemove} />
                    <Label htmlFor="remove-pres">기존 이미지 삭제</Label>
                    <input type="hidden" name="remove" value={remove ? '1' : '0'} />
                  </div>
                )}
                {!remove && (
                  <ImageFileField
                    kind="presentation"
                    label="관련 이미지 (선택)"
                    path={edit?.image_path ?? ''}
                  />
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="pres-start">시작일</Label>
                    <Input
                      type="date"
                      name="start_date"
                      id="pres-start"
                      required={!!end}
                      value={start}
                      onChange={(e) => setStart(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pres-end">종료일</Label>
                    <Input
                      type="date"
                      name="end_date"
                      id="pres-end"
                      min={start}
                      value={end}
                      onChange={(e) => setEnd(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="pres-activity_type_id">활동 유형</Label>
                  <Select
                    disabled={busy}
                    value={category || 'none'}
                    onValueChange={(v) => setCategory(v === 'none' ? '' : v)}
                  >
                    <SelectTrigger id="pres-activity_type_id" className="w-full min-w-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="max-w-[var(--radix-select-trigger-width)]">
                      <SelectItem value="none">미지정</SelectItem>
                      {types.map((item) => (
                        <SelectItem key={item.id} value={item.id} textValue={item.name}>
                          <span className="whitespace-normal break-words">{item.name}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="activity_type_id" value={category} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pres-title">제목 (필수)</Label>
                  <Textarea
                    name="title"
                    id="pres-title"
                    required
                    maxLength={2000}
                    defaultValue={edit?.title ?? ''}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pres-subject">내용</Label>
                  <Textarea
                    id="pres-subject"
                    name="subject"
                    defaultValue={edit?.subject ?? ''}
                    maxLength={10000}
                  />
                </div>
                <Choices
                  single
                  ordered={false}
                  label="활동 장소"
                  options={placeOptions}
                  openBelow
                  createLimit={2000}
                  createOption={async (name) => {
                    setAddingPlace(true);
                    try {
                      const form = new FormData();
                      form.set('kind', 'activity_place');
                      form.set('name', name);
                      form.set('color', '#2563eb');
                      const result = await saveDoctorLookup(form);
                      const saved = result.place;
                      if (!result.ok || !saved?.id)
                        return { message: result.message ?? '장소 등록 결과를 확인해 주세요.' };
                      setAddedPlaces((old) => [...old, saved]);
                      return { id: saved.id };
                    } finally {
                      setAddingPlace(false);
                    }
                  }}
                  values={place ? [place] : []}
                  onChange={(values) => setPlace(values[0] ?? '')}
                  busy={busy || addingPlace}
                />
                <input type="hidden" name="activity_place_id" value={place} />
                <Choices
                  ordered={false}
                  label="관련 의료진"
                  options={directory.map((d) => ({
                    ...d,
                    disabled: d.retired && !edit?.doctorIds.includes(d.id),
                  }))}
                  values={ids}
                  onChange={setIds}
                  busy={busy}
                />
                {[...ids].sort().map((id) => (
                  <input key={id} type="hidden" name="doctor" value={id} />
                ))}
              </fieldset>
              <DialogFooter>
                <AdminSaveButton disabled={busy || addingPlace || !!(end && (!start || end < start))}>
                  {busy && <Spinner />}저장
                </AdminSaveButton>
              </DialogFooter>
            </AdminEditForm>
          </AdminEditDialogContent>
        </Dialog>
      )}
    </div>
  );
}
