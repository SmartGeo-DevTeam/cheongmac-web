'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/app/_components/shadcn/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem } from '@/app/_components/shadcn/dropdown-menu';
import MemberSearch from './search';
import MemberPagination from './pagination';
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type VisibilityState } from '@tanstack/react-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/_components/shadcn/table';
import { Badge } from '@/app/_components/shadcn/badge';
import type { Member } from '@/app/_types/admin/member';
import RoleChangeDialog from './role-change-dialog';
const format = (value: string | null) => value ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value)) : '—';
const memberColumns: ColumnDef<Member>[] = [
  { accessorKey: 'email', enableHiding: false, header: '이메일', cell: ({ row }) => row.original.email ?? '—' },
  { accessorKey: 'role', header: '권한', cell: ({ row }) => <Badge variant="secondary">{row.original.role === 'super_admin' ? '최고 관리자' : row.original.role === 'admin' ? '관리자' : '사용자'}</Badge> },
  { accessorKey: 'created_at', header: '가입일', cell: ({ row }) => format(row.original.created_at) },
  { accessorKey: 'last_sign_in_at', header: '최근 로그인', cell: ({ row }) => format(row.original.last_sign_in_at) },
  { id: 'actions', enableHiding: false, header: '관리', cell: ({ row }) => <RoleChangeDialog member={row.original}/> },
];
export default function MemberDataTable({ rows, focus, query, href, page, total }: { rows: Member[]; focus: string | null; query: string; href: string; page: number; total: number }) {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const columns: ColumnDef<Member>[] = [{ id: "index", header: "No.", enableHiding: false, cell: ({ row }) => `${(page - 1) * 10 + row.index + 1}.` }, ...memberColumns];
  const table = useReactTable({ state: { columnVisibility }, onColumnVisibilityChange: setColumnVisibility, data: rows, columns, getCoreRowModel: getCoreRowModel(), getRowId: row => row.id, manualPagination: true });
  return <div className="w-full min-w-0">
    <div className="flex flex-wrap items-center gap-2 py-4">
      <MemberSearch query={query} href={href}/>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="ml-auto h-8 rounded-lg px-2.5">컬럼 <ChevronDown/></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">{table.getAllLeafColumns().filter(column => column.getCanHide()).map(column => <DropdownMenuCheckboxItem key={column.id} checked={column.getIsVisible()} onCheckedChange={value => column.toggleVisibility(!!value)}>{String(column.columnDef.header)}</DropdownMenuCheckboxItem>)}</DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div className="overflow-hidden rounded-md border"><Table><TableHeader>{table.getHeaderGroups().map(group => <TableRow key={group.id}>{group.headers.map(header => <TableHead key={header.id} className="h-10 px-2">{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>)}</TableRow>)}</TableHeader><TableBody>{table.getRowModel().rows.length ? table.getRowModel().rows.map(row => <TableRow key={row.id} data-state={row.id === focus ? 'selected' : undefined}>{row.getVisibleCells().map(cell => <TableCell key={cell.id} className="p-2">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>)}</TableRow>) : <TableRow><TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 text-center">계정이 없습니다.</TableCell></TableRow>}</TableBody></Table></div>
    <div className="flex flex-wrap items-center justify-end gap-2 py-4">
      <div className="flex-1 text-sm text-cm-muted-foreground">총 {total.toLocaleString('ko-KR')}개 계정</div>
      <MemberPagination page={page} total={total} query={query} href={href}/>
    </div>
  </div>;
}
