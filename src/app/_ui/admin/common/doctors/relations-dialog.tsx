'use client';
import { presentationLabel } from '@/app/_lib/clinic/presentations';
import { useState, useRef } from 'react';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Popover, PopoverTrigger, PopoverContent } from '@/app/_components/shadcn/popover';
import { Label } from '@/app/_components/shadcn/label';
import { Switch } from '@/app/_components/shadcn/switch';
import OrderButtons from '@/app/_components/admin/order-buttons';
import type { Career, CareerItem, Relations, SpecialtyOption } from '@/app/_types/admin/doctor-relations';
function move<T>(items: T[], i: number, d: number) {
  const next = [...items];
  if (i + d >= 0 && i + d < next.length) [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
}
export function Choices({
  createLimit = 120,
  createOption,
  openBelow = false,
  ordered = true,
  single = false,
  label,
  options,
  values,
  onChange,
  busy,
}: {
  createLimit?: number;
  createOption?: (name: string) => Promise<{ id: string } | { message: string }>;
  openBelow?: boolean;
  ordered?: boolean;
  single?: boolean;
  label: string;
  options: { id: string; name: string; disabled?: boolean }[];
  values: string[];
  onChange: (v: string[]) => void;
  busy: boolean;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const name = query.trim().replace(/\s+/g, ' ');
  const exact = options.find((o) => o.name.trim().replace(/\s+/g, ' ').toLowerCase() === name.toLowerCase());
  async function add() {
    if (!createOption || busy || !name || exact) return;
    try {
      const result = await createOption(name);
      if ('message' in result) setError(result.message);
      else select(result.id);
    } catch {
      setError('등록하지 못했습니다. 다시 시도해 주세요.');
    }
  }
  function select(id: string) {
    onChange(single ? [id] : [...new Set([...values, id])]);
    setOpen(false);
    setQuery('');
  }
  const matches = Array.from(new Map(options.map((o) => [o.id, o])).values()).filter(
    (o) =>
      !values.includes(o.id) &&
      !o.disabled &&
      o.name.trim().replace(/\s+/g, ' ').toLowerCase().includes(name.toLowerCase()),
  );
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Popover
        open={open}
        onOpenChange={(v) => {
          if (
            v &&
            openBelow &&
            trigger.current &&
            innerHeight - trigger.current.getBoundingClientRect().bottom < 340
          )
            trigger.current.scrollIntoView({ block: 'center', behavior: 'instant' });
          if (busy && createOption) return;
          setError('');
          setOpen(v);
          if (!v) setQuery('');
        }}
      >
        <PopoverTrigger asChild>
          <Button
            ref={trigger}
            type="button"
            variant="outline"
            className="w-full justify-start"
            disabled={busy || (ordered && values.length >= 200)}
          >
            {label} {single && values.length ? '변경' : '추가'}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="bottom"
          avoidCollisions={!openBelow}
          className={
            openBelow
              ? 'w-[var(--radix-popover-trigger-width)] max-h-[min(16rem,40dvh)] overflow-y-auto p-2'
              : 'w-[var(--radix-popover-trigger-width)] p-2'
          }
        >
          <Input
            autoFocus
            aria-label={`${label} 검색`}
            placeholder={`${label} 검색`}
            value={query}
            disabled={busy}
            maxLength={createOption ? createLimit : undefined}
            onChange={(e) => {
              setError('');
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (matches.length === 1) {
                  if (!e.nativeEvent.isComposing) select(matches[0].id);
                }
              }
            }}
          />
          <div className="mt-2 max-h-60 overflow-y-auto">
            {matches.map((o) => (
              <Button
                key={o.id}
                disabled={busy}
                type="button"
                variant="ghost"
                className="w-full h-auto justify-start whitespace-normal text-left break-all"
                onClick={() => select(o.id)}
              >
                {o.name}
              </Button>
            ))}
            {!matches.length && (
              <p className="p-2 text-sm text-cm-muted-foreground">
                {createOption && exact ? '이미 선택한 항목입니다.' : '검색 결과 없음'}
              </p>
            )}
            {createOption && name && !exact && (
              <>
                <Button
                  type="button"
                  disabled={busy}
                  className="w-full h-auto whitespace-normal break-all"
                  onClick={add}
                >
                  {busy ? '등록 중…' : '‘' + name + '’ 등록 후 선택'}
                </Button>
                <p className="p-2 text-xs text-cm-muted-foreground">
                  공용 목록에 바로 저장됩니다. 환자 정보는 입력하지 마세요.
                </p>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-cm-destructive">
                {error}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {Array.from(new Set(values)).map((id, i) => (
        <div key={id} className="flex items-center justify-between gap-2 rounded-md border p-2">
          <span className="min-w-0 break-words">{options.find((o) => o.id === id)?.name ?? id}</span>
          <div className="flex items-center gap-2">
            {ordered && (
              <OrderButtons
                upDisabled={busy || i === 0}
                downDisabled={busy || i === values.length - 1}
                onUp={() => onChange(move(values, i, -1))}
                onDown={() => onChange(move(values, i, 1))}
              />
            )}
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onChange(values.filter((x) => x !== id))}
            >
              제거
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
export default function RelationFields({
  presentations,
  data,
  setData,
  catalog,
  specialties,
  busy,
}: {
  presentations: import('@/app/_types/clinic/presentation').ManagedPresentation[];
  data: Relations;
  setData: (v: Relations) => void;
  catalog: CareerItem[];
  specialties: SpecialtyOption[];
  busy: boolean;
}) {
  const [careerOpen, setCareerOpen] = useState(false),
    [careerQuery, setCareerQuery] = useState(''),
    [detail, setDetail] = useState<number | null>(null);
  const patch = (i: number, c: Partial<Career>) =>
    setData({ ...data, careers: data.careers.map((x, j) => (i === j ? { ...x, ...c } : x)) });
  return (
    <>
      <input type="hidden" name="relations" value={JSON.stringify(data)} />
      <Choices
        label="전문진료분야"
        options={specialties}
        values={data.specialties}
        busy={busy}
        onChange={(v) => setData({ ...data, specialties: v })}
      />
      <div className="grid gap-2">
        <Label>약력</Label>
        <Popover
          open={careerOpen}
          onOpenChange={(v) => {
            setCareerOpen(v);
            if (!v) setCareerQuery('');
          }}
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start"
              disabled={busy || data.careers.length >= 200}
            >
              약력 추가
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-2">
            <Input
              autoFocus
              placeholder="약력 검색 또는 신규 입력"
              maxLength={2000}
              value={careerQuery}
              onChange={(e) => setCareerQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault();
              }}
            />
            <div className="mt-2 max-h-60 overflow-y-auto">
              {catalog
                .filter(
                  (c) =>
                    c.content.toLowerCase().includes(careerQuery.trim().toLowerCase()) &&
                    !data.careers.some((x) => x.content === c.content),
                )
                .map((c) => (
                  <Button
                    key={c.id}
                    type="button"
                    variant="ghost"
                    className="w-full justify-start whitespace-normal text-left h-auto"
                    onClick={() => {
                      setData({
                        ...data,
                        careers: [
                          ...data.careers,
                          { id: null, content: c.content, period: null, is_featured: false },
                        ],
                      });
                      setCareerOpen(false);
                    }}
                  >
                    {c.content}
                  </Button>
                ))}
            </div>
            {careerQuery.trim() &&
              !catalog.some((c) => c.content === careerQuery.trim()) &&
              !data.careers.some((c) => c.content === careerQuery.trim()) && (
                <div className="grid gap-2 border-t pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setData({
                        ...data,
                        careers: [
                          ...data.careers,
                          { id: null, content: careerQuery.trim(), period: null, is_featured: false },
                        ],
                      });
                      setCareerOpen(false);
                    }}
                  >
                    신규 약력 추가 (저장 시 등록)
                  </Button>
                </div>
              )}
          </PopoverContent>
        </Popover>
        {data.careers.map((c, i) => (
          <div key={c.id ?? `new-${c.content}`} className="grid gap-2 rounded-md border p-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                className="min-w-0 text-left break-words"
                onClick={() => setDetail(detail === i ? null : i)}
              >
                {c.content}
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <OrderButtons
                  upDisabled={busy || i === 0}
                  downDisabled={busy || i === data.careers.length - 1}
                  onUp={() => {
                    setDetail(null);
                    setData({ ...data, careers: move(data.careers, i, -1) });
                  }}
                  onDown={() => {
                    setDetail(null);
                    setData({ ...data, careers: move(data.careers, i, 1) });
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setDetail(null);
                    setData({ ...data, careers: data.careers.filter((_, j) => j !== i) });
                  }}
                >
                  제거
                </Button>
              </div>
            </div>
            {detail === i && (
              <div className="grid gap-2">
                <Label htmlFor={`period-${i}`}>기간</Label>
                <Input
                  id={`period-${i}`}
                  value={c.period ?? ''}
                  maxLength={200}
                  readOnly={busy}
                  onChange={(e) => patch(i, { period: e.target.value || null })}
                />
                <div className="flex items-center gap-2">
                  <Switch
                    id={`featured-${i}`}
                    checked={c.is_featured}
                    disabled={busy}
                    onCheckedChange={(v) => patch(i, { is_featured: v })}
                  />
                  <Label htmlFor={`featured-${i}`}>주요 약력</Label>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <Choices
        ordered={false}
        label="학술·외부 활동"
        options={presentations.map((p) => ({ id: p.id, name: presentationLabel(p) }))}
        values={data.presentations}
        busy={busy}
        onChange={(v) => setData({ ...data, presentations: [...v].sort() })}
      />
    </>
  );
}
