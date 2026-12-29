import type { Presentation } from '@/app/_types/clinic/presentation';
export function lookupName(value: { name: string } | { name: string }[] | null) {
  return (Array.isArray(value) ? value[0] : value)?.name ?? null;
}
export function period(p: Presentation) {
  return p.start_date
    ? p.start_date + (p.end_date && p.end_date !== p.start_date ? ' ~ ' + p.end_date : '')
    : '날짜 미상';
}
export function presentationLabel(p: Presentation) {
  return [period(p), p.category, p.title, p.subject].filter(Boolean).join(' · ');
}

// Calendar selections represent civil days. UTC conversion can shift a Korean date back a day.
function dateKey(d: Date) {
  return [
    String(d.getFullYear()).padStart(4, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function activityInRange(
  p: Pick<Presentation, 'start_date' | 'end_date'>,
  range?: { from?: Date; to?: Date },
) {
  if (!range?.from) return true;
  return (
    !!p.start_date &&
    p.start_date <= dateKey(range.to ?? range.from) &&
    (p.end_date ?? p.start_date) >= dateKey(range.from)
  );
}
