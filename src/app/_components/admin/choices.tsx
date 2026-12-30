'use client';
import { useState, useRef } from 'react';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Popover, PopoverTrigger, PopoverContent } from '@/app/_components/shadcn/popover';
import { Label } from '@/app/_components/shadcn/label';
import OrderButtons from '@/app/_components/admin/order-buttons';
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
  required = false,
  label,
  options: supplied,
  values,
  onChange,
  busy: externalBusy,
}: {
  createLimit?: number;
  createOption?: (name: string) => Promise<{ id: string } | { message: string }>;
  openBelow?: boolean;
  ordered?: boolean;
  single?: boolean;
  required?: boolean;
  label: string;
  options: { id: string; name: string; disabled?: boolean }[];
  values: string[];
  onChange: (v: string[]) => void;
  busy: boolean;
}) {
  const [created,addCreated]=useState<{id:string;name:string;disabled?:boolean}[]>([]);
  const [saving,setSaving]=useState(false);
  const busy=externalBusy||saving;
  const options=[...supplied,...created.filter(x=>!supplied.some(y=>y.id===x.id))];
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const name = query.trim().replace(/\s+/g, ' ');
  const exact = options.find((o) => o.name.trim().replace(/\s+/g, ' ').toLowerCase() === name.toLowerCase());
  async function add() {
    if (!createOption || busy || !name || exact) return;
    try {
      setSaving(true);
      const result = await createOption(name);
      if ('message' in result) setError(result.message);
      else {addCreated(old=>[...old,{id:result.id,name}]);select(result.id);}
    } catch {
      setError('등록하지 못했습니다. 다시 시도해 주세요.');
    } finally {setSaving(false);}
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
            {!required&&<Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onChange(values.filter((x) => x !== id))}
            >
              제거
            </Button>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CategoryChoice({items,initial,field,create,busy,limit=40,onPick}:{
 items:{id:string;name:string}[]; initial?:string;field?:string;busy:boolean;limit?:number;
 create:(name:string)=>Promise<{id:string}|{message:string}>;onPick?:(id:string)=>void
}){
 const [value,setValue]=useState(initial||'');
 return <div className="min-w-0">
  {field&&<input type="hidden" name={field} value={value}/>}
  <Choices required single ordered={false} label="구분" busy={busy} createLimit={limit} options={items}
    values={value?[value]:[]} createOption={create} onChange={([id])=>{setValue(id);onPick?.(id)}}/>
 </div>
}
