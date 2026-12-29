'use client';

import { useMemo, useState, useId } from 'react';
import type { DateRange } from 'react-day-picker';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import DateRangePicker from '@/app/_components/admin/date-range-picker';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/app/_components/shadcn/table';
import { Pagination, PaginationContent, PaginationItem } from '@/app/_components/shadcn/pagination';
import { activityInRange, period, presentationLabel } from '@/app/_lib/clinic/presentations';
import type { ManagedPresentation, RelatedDoctor } from '@/app/_types/clinic/presentation';

type Row = ManagedPresentation & { names: string };
const initialSort: SortingState = [{ id: 'date', desc: true }];
const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
const columns: ColumnDef<Row>[] = [
  {
    id: 'date',
    header: '일자',
    accessorFn: (r) => r.start_date ?? undefined,
    sortUndefined: 'last',
    sortingFn: 'basic',
    sortDescFirst: true,
    cell: ({ row }) => period(row.original),
  },
  {
    accessorKey: 'title',
    header: '제목 및 내용',
    cell: ({ row: { original: r } }) => (
      <div className="min-w-48 max-w-md whitespace-normal [overflow-wrap:anywhere]">
        <p className="font-medium">{r.title}</p>
        {r.subject && (
          <p className="mt-1 whitespace-pre-line text-xs text-cm-muted-foreground">{r.subject}</p>
        )}
      </div>
    ),
  },
  {
    id: 'location',
    header: '활동 장소',
    accessorFn: (r) => r.location ?? undefined,
    sortUndefined: 'last',
    cell: ({ row }) => (
      <div className="min-w-24 max-w-48 whitespace-normal [overflow-wrap:anywhere]">
        {row.original.location || '-'}
      </div>
    ),
  },
  {
    accessorKey: 'names',
    header: '관련 의료진',
    cell: ({ row }) => <div className="min-w-24 max-w-44 whitespace-normal">{row.original.names}</div>,
  },
];

export default function RelatedActivityTable({
  rows,
  directory,
  label,
}: {
  rows: ManagedPresentation[];
  directory: RelatedDoctor[];
  label: string;
}) {
  const id = useId();
  const [query, setQuery] = useState(''),
    [range, setRange] = useState<DateRange>(),
    [sorting, setSorting] = useState(initialSort),
    [page, setPage] = useState(0);
  const data = useMemo(() => {
    const names = new Map(directory.map((d) => [d.id, d.name]));
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => activityInRange(r, range))
      .map((r) => ({
        ...r,
        names:
          r.doctorIds
            .map((i) => names.get(i))
            .filter(Boolean)
            .join(', ') || '미지정',
      }))
      .filter((r) => [presentationLabel(r), r.location, r.names].join(' ').toLowerCase().includes(q));
  }, [rows, directory, query, range]);
  const last = Math.max(0, Math.ceil(data.length / 100) - 1),
    current = Math.min(last, page);
  const table = useReactTable({
    data,
    columns,
    defaultColumn: {
      sortDescFirst: false,
      sortingFn: (a, b, key) =>
        collator.compare(a.getValue<string>(key) ?? '', b.getValue<string>(key) ?? ''),
    },
    getRowId: (r) => r.id,
    enableMultiSort: false,
    enableSortingRemoval: false,
    state: { sorting, pagination: { pageIndex: current, pageSize: 100 } },
    onSortingChange: (update) => {
      setSorting(update);
      setPage(0);
    },
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="max-w-full overflow-x-auto">
          <DateRangePicker
            id={id}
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
        <Input
          aria-label="관련 활동 검색"
          className="h-8 min-w-40 flex-1"
          placeholder="제목, 내용, 장소, 의료진 검색"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setQuery('');
            setRange(undefined);
            setSorting(initialSort);
            setPage(0);
          }}
        >
          초기화
        </Button>
      </div>
      <div className="min-w-0 overflow-hidden rounded-md border [&_[data-slot=table-container]]:max-h-[50dvh] [&_[data-slot=table-container]]:overflow-auto">
        <Table aria-label={label + ' 관련 활동'}>
          <TableHeader className="sticky top-0 z-10 bg-cm-background">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((h) => {
                  const sort = h.column.getIsSorted();
                  const Icon = sort === 'desc' ? ArrowDown : sort === 'asc' ? ArrowUp : ArrowUpDown;
                  return (
                    <TableHead
                      key={h.id}
                      aria-sort={sort === 'desc' ? 'descending' : sort === 'asc' ? 'ascending' : 'none'}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="-ml-2"
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <Icon aria-hidden />
                      </Button>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody key={JSON.stringify([sorting, query, range, current])}>
            {table.getRowModel().rows.map((r) => (
              <TableRow key={r.id}>
                {r.getVisibleCells().map((c) => (
                  <TableCell className="align-top py-3" key={c.id}>
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </TableCell>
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span aria-live="polite">검색 결과 {data.length}건</span>
        {last > 0 && (
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!current}
                  onClick={() => setPage(current - 1)}
                >
                  이전
                </Button>
              </PaginationItem>
              <PaginationItem className="px-2">
                {current + 1} / {last + 1}
              </PaginationItem>
              <PaginationItem>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={current === last}
                  onClick={() => setPage(current + 1)}
                >
                  다음
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  );
}
