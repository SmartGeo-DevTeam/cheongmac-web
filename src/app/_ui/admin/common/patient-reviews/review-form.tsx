'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Textarea } from '@/app/_components/shadcn/textarea';
import { Label } from '@/app/_components/shadcn/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/_components/shadcn/select';
import { Spinner } from '@/app/_components/shadcn/spinner';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import AdminEditForm, { AdminSaveButton } from '@/app/_components/admin/edit-form';
import type { RelatedDoctor } from '@/app/_types/clinic/presentation';
import { saveReview } from '@/app/_lib/admin/common/patient-reviews/actions';
import {
  kinds,
  base,
  images,
  imageKeys,
  type ImageKey,
  type Kind,
  type Review,
} from '@/app/_lib/admin/common/patient-reviews/model';
import { Choices } from '../doctors/relations-dialog';
import { termLabels, type Term, type TermKind } from '@/app/_lib/admin/common/patient-reviews/model';
import { writeTerm } from '@/app/_lib/admin/common/patient-reviews/actions';
import Editor from './editor';

function PickField({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Select
        value={value}
        onValueChange={onChange}
        onOpenChange={(open) => {
          if (!open) return;
          const el = document.getElementById(name);
          if (el && innerHeight - el.getBoundingClientRect().bottom < 340)
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
        }}
      >
        <SelectTrigger id={name} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          position="popper"
          side="bottom"
          align="start"
          avoidCollisions={false}
          className="w-[var(--radix-select-trigger-width)] max-h-[min(16rem,40dvh)]"
        >
          {Object.entries(options).map(([key, v]) => (
            <SelectItem key={key} value={key}>
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <input type="hidden" name={name} value={value === 'none' ? '' : value} />
    </div>
  );
}

export default function ReviewForm({
  types,review: r,
  specialties,
  terms,
  doctors,
  today,
}: {
  types:import('@/app/_lib/admin/common/patient-reviews/model').ReviewType[];review?: Review;
  specialties: Record<string,string>;
  terms: Term[];
  doctors: RelatedDoctor[];
  today: string;
}) {
  const router = useRouter();
  const [diagnoses,setDiagnoses]=useState((r?.patient_review_diagnoses??[]).slice().sort((a,b)=>a.position-b.position).map(d=>d.specialty_id));
  const [pool, setPool] = useState(terms);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState(() => {
    const ids = (kind: TermKind) =>
      (r?.patient_review_terms ?? [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((x) => x.term_id)
        .filter((id) => terms.some((t) => t.kind === kind && t.id === id));
    return { diagnosis: ids('diagnosis'), treatment: ids('treatment') };
  });
  const [code,setCode]=useState<string>(r?.type_code||r?.kind||'reviews');
  const kind=types.find(t=>t.code===code)?.kind||'reviews';
  const 
    [specialtyId, setSpecialtyId] = useState(r?.specialty_id ?? 'none'),
    [gender, setGender] = useState(r?.gender ?? 'none');
  const original = r?.patient_review_doctors.map((x) => x.doctor_id) ?? [];
  const [editorReady, setEditorReady] = useState(false);
  const [ids, setIds] = useState(original),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  function imageField(key: ImageKey) {
    const path = r?.[key];
    return (
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={key}>{images[key]}</Label>
        {key !== 'image_path' && key !== 'motion_path' && (
          <p id={key + '-hint'} className="text-xs text-cm-muted-foreground">
            {key.startsWith('diagnostic_') ? '초음파·CT·혈관조영 등 검사 화면' : '카메라로 직접 촬영한 치료 부위의 겉모습'}
          </p>
        )}
        {path && (
          <div className="flex items-center gap-3">
            <AdminImageThumbnail path={path} label={images[key].replace(/ 이미지$/, '')} className="size-20" />
          </div>
        )}
        <Input id={key} name={key} aria-describedby={key === 'image_path' ? undefined : key + '-hint'} type="file" accept={key === "motion_path" ? "image/png,image/gif" : "image/png,image/jpeg,image/webp"} />
      </div>
    );
  }
  async function submit(form: FormData) {
    if (busy || adding || !editorReady) return;
    const files = imageKeys.map((k) => form.get(k)).filter((f): f is File => f instanceof File);
    if (
      files.some((f) => f.size > 10 * 1024 * 1024) ||
      files.reduce((sum, f) => sum + f.size, 0) > 20 * 1024 * 1024
    ) {
      setError('이미지는 장당 10MB, 한 번에 총 20MB까지 저장할 수 있습니다.');
      return;
    }
    if (!form.get('body')) {
      setError('본문을 입력해 주세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await saveReview(form);
      if (!result.ok) {
        setError(result.message);
        setBusy(false);
        return;
      }
      router.replace(base);
      router.refresh();
    } catch {
      setError('저장 결과를 확인하지 못했습니다. 목록을 확인해 주세요.');
      setBusy(false);
    }
  }
  return (
    <section className="min-w-0 space-y-5">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" aria-label="목록으로">
          <Link href={base}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold">치료 사례 {r ? '수정' : '등록'}</h1>
      </div>
      <p className="text-sm text-cm-muted-foreground">
        관리자 전용으로 저장됩니다. 실명이나 연락처 등 개인을 알아볼 수 있는 정보는 본문과 첨부 이미지에서
        제외해 주세요.
      </p>
      <AdminEditForm
        requireChange={!!r}
        onSubmit={(e) => {
          e.preventDefault();
          void submit(new FormData(e.currentTarget));
        }}
      >
        <input type="hidden" name="id" value={r?.id ?? ''} />
        <input type="hidden" name="updated_at" value={r?.updated_at ?? ''} />
        <div inert={busy} className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
          <section aria-labelledby="review-group-1" className="min-w-0 rounded-xl border bg-cm-card p-5">
            <h2 id="review-group-1" className="mb-5 flex items-center gap-3 text-lg font-semibold">
              <span aria-hidden className="text-sm tabular-nums text-cm-muted-foreground">
                01
              </span>
              기본 정보
            </h2>
            <div className="grid min-w-0 gap-5">
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="review_date">일자 (필수)</Label>
                  <Input type="date" id="review_date" name="review_date" defaultValue={today} required />
                </div>
                <input type="hidden" name="kind" value={kind}/>
                <PickField name="type_code" label="치료유형" value={code} options={Object.fromEntries(types.map(t=>[t.code,t.name]))} onChange={setCode}/>
                <PickField
                  name="specialty_id"
                  label="진료분야"
                  value={specialtyId}
                  options={specialties}
                  onChange={setSpecialtyId}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="title">제목 (필수)</Label>
                <Input
                  name="title"
                  id="title"
                  required
                  maxLength={200}
                  defaultValue={r?.title}
                  placeholder="목록에 표시할 제목"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="summary">내용</Label>
                <Textarea id="summary" name="summary" maxLength={1000} defaultValue={r?.summary ?? ''} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quote">대표 키워드</Label>
                <Input
                  id="quote"
                  name="quote"
                  maxLength={1000}
                  defaultValue={r?.quote ?? ''}
                  placeholder="후기를 대표하는 키워드"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="keywords">서브 키워드</Label>
                <Input
                  id="keywords"
                  name="keywords"
                  defaultValue={r?.keywords.join(', ')}
                  placeholder="쉼표로 구분해 최대 20개 입력"
                />
              </div>
              <div hidden={kind !== 'interviews'}>
                <div className="grid gap-2">
                  <Label htmlFor="youtube">YouTube URL (필수)</Label>
                  <Input
                    id="youtube"
                    name="youtube"
                    type="url"
                    required={kind === 'interviews'}
                    disabled={kind !== 'interviews'}
                    defaultValue={r?.youtube_id ? 'https://youtu.be/' + r.youtube_id : ''}
                    placeholder="https://www.youtube.com/watch?v=…"
                  />
                </div>
              </div>
            </div>
            <h3 className="mt-6 mb-4 border-t pt-5 font-semibold">이미지</h3>
            <div className="grid min-w-0 gap-5">
              <p className="text-xs text-cm-muted-foreground">
                치료 전후 사진과 검사 이미지는 환자 및 진료 정보에서 첨부해 주세요. PNG · JPG · WebP / 장당 10MB, 전체 20MB
              </p>
              {imageField('image_path')}
              {imageField('motion_path')}
              <p className="text-xs text-cm-muted-foreground">메인페이지에 노출할 수 있는 GIF 또는 PNG입니다. 회원에게 공개할 수 있도록 동의받은 비식별 이미지만 등록해 주세요.</p>
              <p className="text-sm text-cm-muted-foreground">회원 전용 · 로그인한 회원만 치료 사례를 열람할 수 있습니다.</p>
              {r?.is_demo && <p className="text-sm text-cm-muted-foreground">시안용 예시 후기입니다.</p>}
              <div className="grid gap-2">
                <Label htmlFor="image_alt">이미지 설명</Label>
                <Input name="image_alt" id="image_alt" maxLength={1000} defaultValue={r?.image_alt ?? ''} />
              </div>
            </div>
          </section>
          <section aria-labelledby="review-group-3" className="min-w-0 rounded-xl border bg-cm-card p-5">
            <h2 id="review-group-3" className="mb-5 flex items-center gap-3 text-lg font-semibold">
              <span aria-hidden className="text-sm tabular-nums text-cm-muted-foreground">
                02
              </span>
              환자 및 진료 정보
            </h2>
            <div className="grid min-w-0 gap-5">
              <div className="grid gap-2">
                <Label htmlFor="display_name">성함 (필수)</Label>
                <Input
                  name="display_name"
                  id="display_name"
                  maxLength={40}
                  defaultValue={r?.display_name ?? '익명'}
                  required
                  aria-describedby="masked-name"
                  placeholder="환자 성함 또는 익명"
                />
                <p id="masked-name" className="text-xs text-cm-muted-foreground">
                  관리자만 전체 이름을 조회할 수 있으며 회원 화면에서는 병원 심볼로 가운데 글자를 가립니다.
                </p>
              </div>
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="age">나이</Label>
                  <Input id="age" name="age" type="number" min={0} max={120} defaultValue={r?.age ?? ''} />
                </div>
                <PickField
                  name="gender"
                  label="성별"
                  value={gender}
                  options={{ none: '미지정', 남성: '남성', 여성: '여성' }}
                  onChange={setGender}
                />
              </div>
              <Choices
                label="담당 의료진"
                ordered={false}
                openBelow
                options={doctors.map((d) => ({ ...d, disabled: d.retired && !original.includes(d.id) }))}
                busy={busy}
                values={ids}
                onChange={setIds}
              />
              {ids.map((id) => (
                <input type="hidden" key={id} name="doctor" value={id} />
              ))}

              <Choices label="진단명" ordered={false} openBelow busy={busy} values={diagnoses} onChange={setDiagnoses}
                options={Object.entries(specialties).filter(([id])=>id!=='none').map(([id,name])=>({id,name}))}/>
              {diagnoses.map(id=><input type="hidden" key={id} name="diagnosis_id" value={id}/>)}
              {r?.diagnosis && <input type="hidden" name="diagnosis" value={r.diagnosis}/>}
              {(['treatment'] as const).map((k) => (
                <div className="grid gap-2" key={k}>
                  <Choices
                    label={termLabels[k]}
                    ordered={false}
                    openBelow
                    busy={busy || adding}
                    values={selected[k]}
                    onChange={(ids) => setSelected((prev) => ({ ...prev, [k]: ids }))}
                    options={pool.filter((t) => t.kind === k)}
                    createOption={async (name) => {
                      setAdding(true);
                      try {
                        const result = await writeTerm(k, name);
                        if (!result.ok) return { message: result.message };
                        const term = result.term;
                        setPool((prev) =>
                          [...prev.filter((t) => t.id !== term.id), term].sort((a, b) =>
                            a.name.localeCompare(b.name, 'ko'),
                          ),
                        );
                        return { id: term.id };
                      } finally {
                        setAdding(false);
                      }
                    }}
                  />
                  {selected[k].map((id) => (
                    <input key={id} type="hidden" name="term" value={id} />
                  ))}
                  {r?.[k] && (
                    <div className="grid gap-2">
                      <Label htmlFor={k}>기존 {termLabels[k]} 문구 (이 후기에만 저장)</Label>
                      <Textarea id={k} name={k} defaultValue={r[k]} maxLength={1000} />
                    </div>
                  )}
                </div>
              ))}
              {(
                [
                  ['prior_treatment', '치료 전 상태', 'before_path', 'diagnostic_before_path'],
                  ['after_treatment', '치료 후 경과', 'after_path', 'diagnostic_after_path'],
                ] as const
              ).map(([name, label, photo, diagnostic]) => (
                <div key={name} className="grid min-w-0 gap-3 border-t pt-4">
                  <Label htmlFor={name}>{label}</Label>
                  <Textarea name={name} id={name} maxLength={1000} defaultValue={r?.[name] ?? ''} />
                  <div className="grid min-w-0 items-start gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {imageField(photo)}
                    {imageField(diagnostic)}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section aria-labelledby="review-group-2" className="min-w-0 border-t pt-6 lg:col-span-2">
            <h2 id="review-group-2" className="mb-5 flex items-center gap-3 text-lg font-semibold">
              <span aria-hidden className="text-sm tabular-nums text-cm-muted-foreground">
                03
              </span>
              본문 (필수)
            </h2>
            <div className="grid min-w-0 gap-5">
              <Editor onReady={setEditorReady} initial={r ? JSON.stringify(r.body) : undefined} />
            </div>
          </section>
        </div>
        <div className="md:sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t bg-cm-background py-4">
          {error && (
            <p role="alert" className="mr-auto text-sm text-cm-destructive">
              {error}
            </p>
          )}
          <Button type="button" variant="outline" disabled={busy} onClick={() => router.push(base)}>
            취소
          </Button>
          <AdminSaveButton disabled={busy || adding || !editorReady}>
            {busy && <Spinner />}
            {r ? '저장' : '등록'}
          </AdminSaveButton>
        </div>
      </AdminEditForm>
    </section>
  );
}
