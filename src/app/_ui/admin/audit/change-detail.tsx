import { Button } from '@/app/_components/shadcn/button';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/_components/shadcn/dialog';
import { alignLines, type DiffLine } from '@/app/_lib/admin/audit/line-diff';
type Snapshot = Record<string, unknown> | null;
function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v !== null && typeof v === 'object') return Object.fromEntries(Object.entries(v).sort(([a],[b]) => a.localeCompare(b)).map(([k,x]) => [k,canonical(x)]));
  return v;
}
function display(v: unknown): string[] { return v === undefined ? [] : JSON.stringify(canonical(v), null, 2).split('\n'); }
function Line({ value, side }: { value?: DiffLine; side: 'before' | 'after' }) {
  // Explicit palette avoids inherited site dark selectors and low contrast.
  const background = !value ? '#f6f8fa' : !value.changed ? '#ffffff' : side === 'before' ? '#ffebe9' : '#dafbe1';
  const color = value?.changed ? side === 'before' ? '#82071e' : '#116329' : '#24292f';
  return <div className="grid min-w-0 grid-cols-[3rem_1.5rem_minmax(0,1fr)] font-mono text-xs leading-6" style={{ backgroundColor: background, color }}>
    <span className="select-none border-r border-black/10 px-2 text-right">{value?.number}</span>
    <span className="select-none text-center">{value?.changed ? side === 'before' ? '−' : '+' : ''}</span>
    <span className="min-w-0 whitespace-pre-wrap break-all pr-3">{value?.text ?? ''}</span>
  </div>;
}
export default function AuditChangeDetail({before,after,entity}:{before:Snapshot;after:Snapshot;entity:string}) {
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].sort().filter(k => JSON.stringify(canonical(before?.[k])) !== JSON.stringify(canonical(after?.[k])));
  return <Dialog><DialogTrigger asChild><Button variant="outline" size="sm">상세 변경 내역</Button></DialogTrigger>
    <DialogContent className="max-h-[90vh] overflow-y-auto gap-9 sm:max-w-5xl">
      <DialogHeader><DialogTitle>상세 변경 내역</DialogTitle><DialogDescription>{entity} · 읽기 전용</DialogDescription></DialogHeader>
      <div className="grid min-w-0 gap-4">
        {!keys.length && <p className="text-sm text-cm-muted-foreground">기록된 변경 필드가 없습니다.</p>}
        {keys.map(k => <section key={k} className="min-w-0 overflow-hidden rounded-md border border-cm-border">
          <h3 className="break-all border-b border-cm-border bg-cm-muted px-3 py-2 font-mono text-sm">{k}</h3>
          <div className="overflow-x-auto">
            <div className="min-w-[36rem]">
              <div className="grid grid-cols-2 divide-x border-b border-cm-border bg-cm-muted text-xs font-semibold">
                <div className="px-3 py-2">− 수정 전</div><div className="px-3 py-2">+ 수정 후</div>
              </div>
              {alignLines(display(before?.[k]), display(after?.[k])).map((row, index) => <div key={index} className="grid grid-cols-2 divide-x divide-[#d0d7de]">
                <Line value={row.before} side="before"/><Line value={row.after} side="after"/>
              </div>)}
            </div>
          </div>
        </section>)}
      </div>
    </DialogContent></Dialog>;
}
