'use client';
import { useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/_components/shadcn/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/app/_components/shadcn/table';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/app/_components/shadcn/dialog';
import { Input } from '@/app/_components/shadcn/input';
import { Button } from '@/app/_components/shadcn/button';
import { Label } from '@/app/_components/shadcn/label';
import { Spinner } from '@/app/_components/shadcn/spinner';
import { termLabels, type Term, type TermKind } from '@/app/_lib/admin/common/patient-reviews/model';
import { writeTerm } from '@/app/_lib/admin/common/patient-reviews/actions';
import ReviewTypes from './review-types';
const kinds: TermKind[] = ['treatment'];
export default function ReviewTabs({ children, terms,types }: {types:import('@/app/_lib/admin/common/patient-reviews/model').ReviewType[]; children: ReactNode; terms: Term[] }) {
  return (
    <Tabs defaultValue="reviews">
      <TabsList>
        <TabsTrigger value="reviews">치료 사례 목록</TabsTrigger>
        {kinds.map((k) => (
          <TabsTrigger key={k} value={k}>
            {termLabels[k]}
          </TabsTrigger>
        ))}
      <TabsTrigger value="types">치료유형</TabsTrigger></TabsList>
      <TabsContent value="types"><ReviewTypes types={types}/></TabsContent>
      <TabsContent value="reviews">{children}</TabsContent>
      {kinds.map((k) => (
        <TabsContent key={k} value={k}>
          <TermTable kind={k} terms={terms.filter((t) => t.kind === k)} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
const date = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Seoul',
});
function TermTable({ kind, terms }: { kind: TermKind; terms: Term[] }) {
  const label = termLabels[kind];
  const [query, search] = useState(''),
    [page, setPage] = useState(0);
  const [editing, edit] = useState<{ item?: Term; remove?: boolean } | null>(null);
  const [name, setName] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const rows = terms.filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase()));
  const last = Math.max(0, Math.ceil(rows.length / 100) - 1),
    current = Math.min(page, last);
  const action = editing?.remove ? '삭제' : editing?.item ? '수정' : '등록';
  function open(item?: Term, remove = false) {
    edit({ item, remove });
    setName(item?.name ?? '');
    setError('');
  }
  const clean = name.trim().replace(/\s+/g, ' ');
  async function save() {
    if (!editing || busy) return;
    if (
      !editing.remove &&
      terms.some((t) => t.id !== editing.item?.id && t.name.toLowerCase() === clean.toLowerCase())
    ) {
      setError('이미 등록된 이름입니다.');
      return;
    }
    setBusy(true);
    try {
      const res = await writeTerm(kind, clean, editing.item, editing.remove);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      edit(null);
      if (!editing.remove) {
        search('');
        setPage(
          Math.floor(
            terms.filter((t) => t.id !== res.term.id && t.name.localeCompare(res.term.name, 'ko') < 0)
              .length / 100,
          ),
        );
      }
    } catch {
      setError('저장하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex items-center gap-2 py-4">
        <Input
          className="h-8 max-w-sm"
          aria-label={label + ' 검색'}
          placeholder={label + ' 검색...'}
          value={query}
          onChange={(e) => {
            search(e.target.value);
            setPage(0);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            search('');
            setPage(0);
          }}
        >
          초기화
        </Button>
        <Button className="ml-auto" onClick={() => open()}>
          등록
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {['No.', label, '관리', '생성 일시', '최종 편집 일시'].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(current * 100, current * 100 + 100).map((t, i) => (
              <TableRow key={t.id}>
                <TableCell>{current * 100 + i + 1}</TableCell>
                <TableCell className="whitespace-normal break-all">{t.name}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => open(t)}>
                      수정
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => open(t, true)}>
                      삭제
                    </Button>
                  </div>
                </TableCell>
                <TableCell>{date.format(new Date(t.created_at))}</TableCell>
                <TableCell>{date.format(new Date(t.updated_at))}</TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {query ? '검색 결과가 없습니다.' : '등록된 항목이 없습니다.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end gap-2 py-4 text-sm">
        <span className="mr-auto">총 {rows.length}개</span>
        <Button variant="outline" size="sm" disabled={!current} onClick={() => setPage(current - 1)}>
          이전
        </Button>
        {current + 1} / {last + 1}
        <Button variant="outline" size="sm" disabled={current === last} onClick={() => setPage(current + 1)}>
          다음
        </Button>
      </div>
      <Dialog
        open={!!editing}
        onOpenChange={(v) => {
          if (!v && !busy) edit(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {label} {action}
          </DialogTitle>
          <DialogDescription>
            {editing?.remove
              ? '후기에 연결된 항목은 삭제할 수 없습니다.'
              : editing?.item
                ? '연결된 모든 후기에서 이름이 변경됩니다.'
                : '모든 후기에서 사용할 공용 항목입니다. 환자 정보는 입력하지 마세요.'}
          </DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            {editing?.remove ? (
              <p className="break-all">‘{name}’ 항목을 삭제할까요?</p>
            ) : (
              <>
                <Label htmlFor={kind}>{label}</Label>
                <Input
                  id={kind}
                  required
                  maxLength={120}
                  disabled={busy}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                />
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-cm-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={() => edit(null)}>
                취소
              </Button>
              <Button
                type="submit"
                variant={editing?.remove ? 'destructive' : 'default'}
                disabled={busy || !clean || (!editing?.remove && clean === editing?.item?.name)}
              >
                {busy && <Spinner />}
                {action}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
