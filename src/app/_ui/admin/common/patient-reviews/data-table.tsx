'use client';

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/app/_components/shadcn/table';
import { Pagination, PaginationContent, PaginationItem } from '@/app/_components/shadcn/pagination';

import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/app/_components/shadcn/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/app/_components/shadcn/select';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import PositionBadge from "@/app/_components/admin/position-badge";
import { kinds, base, type ReviewRow as Row } from '@/app/_lib/admin/common/patient-reviews/model';
import type { RelatedDoctor } from '@/app/_types/clinic/presentation';
const fmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'short',
  timeStyle: 'short',
});
export default function PatientReviewTable({ rows, doctors,types }: {types:import('@/app/_lib/admin/common/patient-reviews/model').ReviewType[]; rows: Row[]; doctors: RelatedDoctor[] }) {
  const [kind, setKind] = useState('all'),
    [doctor, setDoctor] = useState('all'),
    [query, setQuery] = useState(''),
    [page, setPage] = useState(0);
  const names = new Map(doctors.map((d) => [d.id, d.name]));
  const linked = (r: Row) =>
    r.patient_review_doctors.map((d) => names.get(d.doctor_id)).join(', ') || '미지정';
  const data = rows.filter(
    (r) =>
      (kind === 'all' || (r.type_code||r.kind) === kind) &&
      (doctor === 'all' || r.patient_review_doctors.some((d) => d.doctor_id === doctor)) &&
      [r.title, r.display_name, r.specialty?.name ?? '기타', linked(r)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const columns: ColumnDef<Row>[] = [
    { header: 'No.', cell: ({ row }) => String(row.index + 1) + '.' },
    {
      header: '이미지',
      cell: ({ row }) => (
        <AdminImageThumbnail
          label=""
          path={row.original.image_path || row.original.before_path || row.original.after_path}
          className="size-12"
        />
      ),
    },
    { header: '일자', accessorKey: 'review_date' },
    {header:'열람 권한',cell:({row})=><Badge variant="secondary">{row.original.is_demo?'예시 · ':''}회원 전용</Badge>},
    {
      header:'치료유형',cell:({row})=>{
       const r=row.original, type=types.find(t=>t.code===(r.type_code||r.kind));
       return <PositionBadge name={type?.name||kinds[r.kind]} color={type?.color}/>;
      },
    },
    { header: '진료분야', id: 'specialty', accessorFn: (row) => row.specialty?.name ?? '기타' },
    {
      header: '제목',
      cell: ({ row }) => (
        <Link
          className="block min-w-48 max-w-sm whitespace-normal break-words font-medium hover:underline"
          href={base + '/' + row.original.id + '/edit'}
        >
          {row.original.title}
        </Link>
      ),
    },
    { header: '환자 표시명', accessorKey: 'display_name' },
    { header: '관련 의료진', cell: ({ row }) => linked(row.original) },
    {
      header: '관리',
      cell: ({ row }) => (
        <Button variant="outline" size="sm" asChild>
          <Link href={base + '/' + row.original.id + '/edit'}>수정</Link>
        </Button>
      ),
    },
    { header: '생성 일시', cell: ({ row }) => fmt.format(new Date(row.original.created_at)) },
    { header: '최종 편집 일시', cell: ({ row }) => fmt.format(new Date(row.original.updated_at)) },
  ];
  const last = Math.max(0, Math.ceil(data.length / 100) - 1),
    current = Math.min(last, page);
  const table = useReactTable({
    data,
    columns,
    state: { pagination: { pageIndex: current, pageSize: 100 } },
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 py-4">
        <Select
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            setPage(0);
          }}
        >
          <SelectTrigger aria-label="후기 유형" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 유형</SelectItem>
            {types.map(({code:v,name:label}) => (
              <SelectItem key={v} value={v}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={doctor}
          onValueChange={(v) => {
            setDoctor(v);
            setPage(0);
          }}
        >
          <SelectTrigger aria-label="의료진 필터" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 의료진</SelectItem>
            {doctors.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-8 max-w-sm"
          aria-label="치료 사례 검색"
          placeholder="제목, 환자 표시명, 진료분야, 의료진 검색"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setPage(0);
            setQuery('');
            setKind('all');
            setDoctor('all');
          }}
        >
          초기화
        </Button>
        <Button asChild className="ml-auto">
          <Link href={base + '/new'}>등록</Link>
        </Button>
      </div>
      <div className="overflow-hidden rounded-md border">
        <Table aria-label="치료 사례 목록">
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
              <TableRow key={r.id}>
                {r.getVisibleCells().map((c) => (
                  <TableCell key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
            {!data.length && (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-28 text-center text-cm-muted-foreground">
                  {rows.length ? '검색 결과가 없습니다.' : '등록된 치료 사례가 없습니다.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between py-4 text-sm">
        <span>총 {data.length}건</span>
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <Button size="sm" variant="outline" disabled={!current} onClick={() => setPage(current - 1)}>
                이전
              </Button>
            </PaginationItem>
            <PaginationItem className="px-2">
              {current + 1} / {last + 1}
            </PaginationItem>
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
    </div>
  );
}
