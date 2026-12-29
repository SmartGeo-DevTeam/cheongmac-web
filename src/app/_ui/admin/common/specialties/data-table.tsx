'use client';
import { Tabs, TabsList, TabsTrigger } from '@/app/_components/shadcn/tabs';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/app/_components/shadcn/table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Badge } from '@/app/_components/shadcn/badge';
import type { Specialty } from '@/app/_types/admin/specialty';
import { reorderSpecialties } from '@/app/_lib/admin/common/specialties/actions';
import SpecialtyEditor from './editor';
import OrderButtons from '@/app/_components/admin/order-buttons';
export default function SpecialtyTree({
  rows,
  medicalOnly = false,
}: {
  rows: Specialty[];
  medicalOnly?: boolean;
}) {
  const [parent, setParent] = useState('all');
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const groups = useMemo(() => {
    const m = new Map<string, Specialty[]>();
    for (const r of rows) {
      const k = r.parent_id ?? '';
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    for (const a of m.values())
      a.sort((x, y) => x.navigation_order - y.navigation_order || x.id.localeCompare(y.id));
    return m;
  }, [rows]);
  const orderedRows = useMemo(() => {
    const result: Specialty[] = [];
    const seen = new Set<string>();
    function visit(parent: string) {
      for (const row of groups.get(parent) ?? []) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        result.push(row);
        visit(row.id);
      }
    }
    visit('');
    return result;
  }, [groups]);
  const roots = (groups.get('') ?? []).filter(
    (r) => !medicalOnly || ['vascular', 'general'].includes(r.code),
  );
  const visibleIds = new Set<string>();
  function mark(r: Specialty) {
    if (visibleIds.has(r.id)) return;
    visibleIds.add(r.id);
    (groups.get(r.id) ?? []).forEach(mark);
  }
  roots.forEach(mark);
  const matches = (r: Specialty) => `${r.name} ${r.href}`.toLowerCase().includes(query.trim().toLowerCase());
  async function move(source: string, target: string) {
    if (busy || source === target) return;
    const a = rows.find((r) => r.id === source),
      b = rows.find((r) => r.id === target);
    if (!a || !b || a.parent_id !== b.parent_id) {
      toast.error('같은 상위 분류 내에서만 이동할 수 있습니다.');
      return;
    }
    const siblings = [...(groups.get(a.parent_id ?? '') ?? [])];
    const from = siblings.findIndex((r) => r.id === source),
      to = siblings.findIndex((r) => r.id === target);
    siblings.splice(from, 1);
    siblings.splice(to, 0, a);
    setBusy(true);
    try {
      const result = await reorderSpecialties(
        a.parent_id,
        siblings.map((r) => ({ id: r.id, version: r.updated_at })),
      );
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success('메뉴 순서를 변경했습니다.');
      router.refresh();
    } catch {
      toast.error('순서 변경에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  }
  function hasMatch(r: Specialty, seen = new Set<string>()): boolean {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return matches(r) || (groups.get(r.id) ?? []).some((c) => hasMatch(c, seen));
  }
  function node(r: Specialty, depth: number, ancestors = new Set<string>()) {
    if (ancestors.has(r.id) || (query.trim() && !hasMatch(r))) return null;
    const next = new Set(ancestors).add(r.id);
    const children = groups.get(r.id) ?? [],
      siblings = groups.get(r.parent_id ?? '') ?? [],
      index = siblings.findIndex((x) => x.id === r.id),
      closed = collapsed.includes(r.id) && !query.trim();
    const canToggle = children.length > 0 && !query.trim();
    const toggle = () => {
      if (canToggle) setCollapsed((v) => (v.includes(r.id) ? v.filter((id) => id !== r.id) : [...v, r.id]));
    };
    return (
      <div key={r.id} className="min-w-0 space-y-2">
        <div
          className={`flex min-w-0 flex-wrap items-center gap-2 rounded-lg border p-3 ${children.length === 0 ? 'px-5' : ''} ${canToggle ? 'cursor-pointer' : ''} ${r.is_published ? 'bg-white' : 'bg-gray-100'} ${query.trim() && matches(r) ? 'ring-2 ring-cm-ring' : ''}`}
          onClick={(e) => {
            if (
              e.target instanceof Element &&
              e.target.closest('button,a,input,select,textarea,[role=dialog],[role=button]')
            )
              return;
            toggle();
          }}
        >
          {children.length > 0 ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`${r.name} ${closed ? '펼치기' : '접기'}`}
              aria-expanded={!closed}
              disabled={!!query.trim()}
              onClick={toggle}
            >
              {closed ? <ChevronRight /> : <ChevronDown />}
            </Button>
          ) : null}
          <div className="min-w-0 flex-1 basis-32">
            <div className="font-semibold break-words">{r.name}</div>
            <div className="break-all text-xs text-cm-muted-foreground">{r.href}</div>
          </div>
          <div className="flex flex-wrap items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <Badge variant={r.is_published ? 'default' : 'secondary'}>
              {r.is_published ? '활성화' : '비활성화'}
            </Badge>
            <SpecialtyEditor rows={orderedRows} item={r} />
            <OrderButtons
              label={r.name}
              upDisabled={busy || (medicalOnly && depth === 0) || index === 0}
              downDisabled={busy || (medicalOnly && depth === 0) || index === siblings.length - 1}
              onUp={() => void move(r.id, siblings[index - 1].id)}
              onDown={() => void move(r.id, siblings[index + 1].id)}
            />
            <Badge
              variant="outline"
              className={`w-fit justify-center border-transparent ${depth === 0 ? 'bg-[#dbeafe] text-[#1e40af]' : depth === 1 ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#f3e8ff] text-[#6b21a8]'}`}
            >
              {depth + 1}차 메뉴
            </Badge>
          </div>
        </div>
        {!closed && children.length > 0 && (
          <div
            className={`ml-2 space-y-2 border-l border-cm-muted-foreground/40 ${depth === 0 ? 'pl-4 sm:ml-5 sm:pl-8' : 'pl-6 sm:ml-5 sm:pl-12'}`}
          >
            {children.map((c) => node(c, depth + 1, next))}
          </div>
        )}
      </div>
    );
  }
  if (medicalOnly) {
    const parents = orderedRows.filter((p) => visibleIds.has(p.id) && groups.get(p.id)?.length);
    const selected = parents.some((p) => p.id === parent) ? parent : 'all';
    const visible = orderedRows.filter(
      (r) => visibleIds.has(r.id) && (selected === 'all' || r.parent_id === selected) && matches(r),
    );
    return (
      <section className="min-w-0">
        <h1 className="text-xl font-semibold">진료분야</h1>
        <Tabs value={selected} onValueChange={setParent} className="mt-4">
          <TabsList aria-label="상위 분류" className="max-w-full h-auto! flex-wrap justify-start">
            <TabsTrigger value="all">전체</TabsTrigger>
            {parents.map((p) => (
              <TabsTrigger key={p.id} value={p.id}>
                {p.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2 py-4">
          <Input
            className="h-8 max-w-sm"
            placeholder="진료분야 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery('');
              setParent('all');
            }}
          >
            초기화
          </Button>
        </div>
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {['No.', '활성화', '진료분야', '상위 분류', '경로', '순서', '관리'].map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((r, i) => {
                const siblings = groups.get(r.parent_id ?? '') ?? [],
                  index = siblings.findIndex((x) => x.id === r.id);
                return (
                  <TableRow key={r.id} className={r.is_published ? 'bg-white' : 'bg-gray-100'}>
                    <TableCell>{i + 1}.</TableCell>
                    <TableCell>
                      <Badge variant={r.is_published ? 'green' : 'gray'}>
                        {r.is_published ? '활성화' : '비활성화'}
                      </Badge>
                    </TableCell>
                    <TableCell>{r.name}</TableCell>
                    <TableCell>{rows.find((x) => x.id === r.parent_id)?.name ?? '-'}</TableCell>
                    <TableCell>{r.href}</TableCell>
                    <TableCell>
                      <OrderButtons
                        label={r.name}
                        upDisabled={busy || !r.parent_id || index === 0}
                        downDisabled={busy || !r.parent_id || index === siblings.length - 1}
                        onUp={() => void move(r.id, siblings[index - 1].id)}
                        onDown={() => void move(r.id, siblings[index + 1].id)}
                      />
                    </TableCell>
                    <TableCell>
                      <SpecialtyEditor rows={orderedRows} item={r} />
                    </TableCell>
                  </TableRow>
                );
              })}
              {!visible.length && (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    검색 결과가 없습니다.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <p className="py-4 text-sm text-cm-muted-foreground">총 {visible.length}건</p>
      </section>
    );
  }
  return (
    <section className="min-w-0 w-full">
      <h1 className="text-xl font-semibold">{medicalOnly ? '진료분야' : '메뉴'}</h1>
      <div className="flex flex-wrap items-center gap-2 py-4">
        <Input
          className="max-w-sm"
          placeholder="메뉴명 또는 경로 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button
          variant="outline"
          onClick={() => {
            setQuery('');
            setCollapsed([]);
          }}
        >
          전체 펼치기
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setQuery('');
            setCollapsed(rows.filter((r) => groups.has(r.id)).map((r) => r.id));
          }}
        >
          전체 접기
        </Button>
        {!medicalOnly && <SpecialtyEditor rows={orderedRows} />}
      </div>
      <p className="mb-3 text-sm text-cm-muted-foreground">
        총 {visibleIds.size}개 · 같은 상위 분류의 화살표로 순서를 변경하세요.{' '}
        {query && `검색 결과 ${rows.filter((r) => visibleIds.has(r.id) && matches(r)).length}개`}
      </p>
      <div className="space-y-2 rounded-lg border p-3 sm:p-4">
        {roots.map((r) => node(r, 0))}
        {query.trim() && !rows.some((r) => visibleIds.has(r.id) && matches(r)) && (
          <p className="py-6 text-center text-sm text-cm-muted-foreground">검색 결과가 없습니다.</p>
        )}
      </div>
    </section>
  );
}
