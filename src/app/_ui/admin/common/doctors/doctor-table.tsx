'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Textarea } from '@/app/_components/shadcn/textarea';
import { Label } from '@/app/_components/shadcn/label';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/app/_components/shadcn/select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/app/_components/shadcn/table';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/app/_components/shadcn/dialog';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/app/_components/shadcn/alert-dialog';
import { Pagination, PaginationContent, PaginationItem } from '@/app/_components/shadcn/pagination';
import AdminEditDialogContent from '@/app/_components/admin/edit-dialog-content';
import AdminEditForm, { AdminSaveButton } from '@/app/_components/admin/edit-form';
import { OrderCell } from '@/app/_components/admin/order-buttons';
import { saveDoctor, moveDoctor, saveDoctorLookup } from '@/app/_lib/admin/common/doctors/actions';
import type { Doctor } from '@/app/_types/admin/doctor';
import type { DoctorLookup } from '@/app/_types/admin/doctor-lookup';
import DoctorAssetFields, { savePendingDoctorAssets } from './assets-dialog';
import RelationFields, { Choices } from './relations-dialog';
import AdminLoading from '@/app/_components/admin/loading';
import { videoId } from '@/app/_lib/admin/common/patient-reviews/model';
import { loadDoctorRelations } from '@/app/_lib/admin/common/doctors/actions';
import PositionBadge from './position-badge';
import { Spinner } from '@/app/_components/shadcn/spinner';
import type { Relations, CareerItem } from '@/app/_types/admin/doctor-relations';
import type { SpecialtyOption } from '@/app/_types/admin/doctor-relations';
const fmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'short',
  timeStyle: 'short',
});
export default function DoctorTable({
  presentations,
  rows,
  positions,
  qualifications,
  specialties,
}: {
  presentations: import('@/app/_types/clinic/presentation').ManagedPresentation[];
  rows: Doctor[];
  positions: DoctorLookup[];
  qualifications: DoctorLookup[];
  specialties: SpecialtyOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(''),
    [page, setPage] = useState(1),
    [edit, setEdit] = useState<Doctor | null | undefined>(undefined),
    [position, setPosition] = useState('none'),
    [status, setStatus] = useState('draft'),
    [busy, setBusy] = useState(false),
    [retire, setRetire] = useState<FormData | null>(null);
  const [assetValid, setAssetValid] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [relations, setRelations] = useState<Relations | null>(null),
    [catalog, setCatalog] = useState<CareerItem[]>([]),
    [loadError, setLoadError] = useState(''),
    [initialRelations, setInitialRelations] = useState('');
  const active = rows
    .filter((r) => r.status === 'active')
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const filtered = rows
    .filter((r) => !hidden.includes(r.id))
    .filter((r) =>
      [r.name, r.english_name, r.slug].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())),
    );
  const last = Math.max(1, Math.ceil(filtered.length / 100)),
    current = Math.min(page, last);
  async function open(r: Doctor | null) {
    setRelations(null);
    setLoadError('');
    setCatalog([]);
    setAssetValid(true);
    setBlocked(false);
    setPosition(r?.position_id ?? 'none');
    setStatus(r?.status ?? 'draft');
    setEdit(r);
    if (r) {
      setBusy(true);
      try {
        const result = await loadDoctorRelations(r.id, r.updated_at);
        if (result.ok) {
          setRelations(result.relations);
          setInitialRelations(JSON.stringify(result.relations));
          setCatalog(result.careerItems);
        } else setLoadError(result.message);
      } catch {
        setLoadError('관계 조회 실패');
      } finally {
        setBusy(false);
      }
    }
  }
  async function run(action: () => Promise<{ ok: boolean; message?: string }>, close = false) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await action();
      if (!result.ok) {
        toast.error(result.message ?? '저장 실패');
        return;
      }
      toast.success('저장했습니다.');
      if (close) setEdit(undefined);
      startTransition(() => router.refresh());
    } catch {
      toast.error('변경 결과를 확인하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }
  function move(r: Doctor, d: number) {
    const i = active.findIndex((x) => x.id === r.id),
      n = active[i + d];
    if (n && !busy && !pending) void run(() => moveDoctor(r.id, r.updated_at, n.id, n.updated_at, d));
  }
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 py-4">
        <Input
          className="h-8 max-w-sm"
          placeholder="의료진 검색..."
          aria-label="의료진 검색"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setQ('');
            setPage(1);
          }}
        >
          초기화
        </Button>
        <Button className="ml-auto" disabled={busy} onClick={() => open(null)}>
          등록
        </Button>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {[
                'No.',
                '이미지 미리보기',
                '직책',
                '구분',
                '이름',
                '영문 이름',
                '노출 순서',
                '관리',
                '생성 일시',
                '최종 편집 일시',
              ].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.slice((current - 1) * 100, current * 100).map((r, i) => {
              const index = active.findIndex((x) => x.id === r.id);
              return (
                <TableRow key={r.id} className={r.status === 'active' ? 'bg-white' : 'bg-gray-100'}>
                  <TableCell>{(current - 1) * 100 + i + 1}.</TableCell>
                  <TableCell>
                    <div className="flex items-end gap-2">
                      <AdminImageThumbnail
                        path={r.doctor_assets?.find((a) => a.asset_type === 'profile')?.asset_path}
                        label="프로필"
                        className="size-10"
                      />
                      <AdminImageThumbnail
                        path={r.doctor_assets?.find((a) => a.asset_type === 'motion')?.asset_path}
                        label="GIF"
                        className="size-10"
                        previewQuery="?preview=1"
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    {r.position_id ? (
                      <PositionBadge
                        color={positions.find((p) => p.id === r.position_id)?.color}
                        name={positions.find((p) => p.id === r.position_id)?.name ?? '-'}
                      />
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {r.doctor_qualifications?.length
                        ? [...r.doctor_qualifications]
                            .sort((a, b) => a.sort_order - b.sort_order)
                            .map((q) => {
                              const item = qualifications.find((x) => x.id === q.qualification_id);
                              return (
                                <PositionBadge
                                  key={q.qualification_id}
                                  color={item?.color}
                                  name={item?.name ?? '-'}
                                />
                              );
                            })
                        : '-'}
                    </div>
                  </TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.english_name ?? '-'}</TableCell>
                  <TableCell className="w-px">
                    <OrderCell index={index} count={active.length} disabled={busy || pending} label={r.name} onMove={(d) => move(r, d)} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => open(r)}
                      >
                        수정
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>{fmt.format(new Date(r.created_at))}</TableCell>
                  <TableCell>{fmt.format(new Date(r.updated_at))}</TableCell>
                </TableRow>
              );
            })}
            {!filtered.length && (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center">
                  등록된 의료진이 없습니다.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-2 py-4">
        <span className="text-sm text-cm-muted-foreground">총 {filtered.length}건</span>
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <Button
                size="sm"
                variant="outline"
                disabled={current === 1}
                onClick={() => setPage(current - 1)}
              >
                이전
              </Button>
            </PaginationItem>
            {[...new Set([1, current - 1, current, current + 1, last].filter((n) => n >= 1 && n <= last))]
              .sort((a, b) => a - b)
              .map((n) => (
                <PaginationItem key={n}>
                  <Button
                    size="sm"
                    variant={n === current ? 'outline' : 'ghost'}
                    aria-current={n === current ? 'page' : undefined}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </Button>
                </PaginationItem>
              ))}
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
      {edit !== undefined && (
        <Dialog
          open={true}
          onOpenChange={(v) => {
            if (!v && !busy) setEdit(undefined);
          }}
        >
          <AdminEditDialogContent>
            <DialogHeader>
              <DialogTitle>의료진 {edit ? '수정' : '등록'}</DialogTitle>
              <DialogDescription>
                신규 의료진은 작성 중 상태로 등록됩니다. 재직 전환에는 직책이 필요합니다. 프로필 미등록 시
                기본 이미지를 사용합니다.
              </DialogDescription>
            </DialogHeader>
            {edit && !relations ? (
              loadError ? (
                <p role="alert">{loadError}</p>
              ) : (
                <AdminLoading />
              )
            ) : (
              <AdminEditForm
                key={`master-${edit?.id ?? 'new'}`}
                requireChange={!!edit}
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  if (busy || blocked || !assetValid) return;
                  for (let i=0;i<4;i++) {
                    const value=String(form.get('video_'+i)??'').trim();
                    if(value&&!videoId(value)){
                      toast.error('유튜브 영상 주소를 확인해 주세요.');
                      e.currentTarget.querySelector<HTMLInputElement>('#video-'+i)?.focus();
                      return;
                    }
                  }
                  if (form.get('relations') === initialRelations) form.delete('relations');
                  if (status === 'retired') {
                    if (form.has('relations')) {
                      toast.error('관계 정보 변경을 취소한 후 퇴사 처리해 주세요.');
                      return;
                    }
                    if (
                      ['profile', 'motion'].some((k) => {
                        const f = form.get(`asset_${k}`);
                        return (f instanceof File && f.size > 0) || form.get(`remove_${k}`) === '1';
                      })
                    ) {
                      toast.error('이미지 변경을 취소한 후 퇴사 처리해 주세요.');
                      return;
                    }
                    setRetire(form);
                    return;
                  }
                  if (busy || blocked || !assetValid) return;
                  void run(async () => {
                    try {
                      if (edit) {
                        const version = await savePendingDoctorAssets(edit, form);
                        form.set('updated_at', version);
                      }
                      for (const k of ['profile', 'motion']) {
                        form.delete(`asset_${k}`);
                        form.delete(`remove_${k}`);
                      }
                      const result = await saveDoctor(form);
                      if (!result.ok) {
                        setBlocked(true);
                        startTransition(() => router.refresh());
                        return {
                          ok: false,
                          message:
                            result.message +
                            ' 일부 이미지 변경이 반영됐을 수 있습니다. 창을 다시 열어 확인해 주세요.',
                        };
                      }
                      return result;
                    } catch {
                      setBlocked(true);
                      startTransition(() => router.refresh());
                      return {
                        ok: false,
                        message:
                          '저장 중 오류가 발생했습니다. 일부 이미지가 반영됐을 수 있으니 창을 다시 열어 확인해 주세요.',
                      };
                    }
                  }, true);
                }}
              >
                <input type="hidden" name="id" value={edit?.id ?? ''} />
                <input type="hidden" name="updated_at" value={edit?.updated_at ?? ''} />
                {edit && (
                  <DoctorAssetFields
                    key={`assets-${edit.id}`}
                    doctor={edit}
                    disabled={busy || blocked}
                    onValid={setAssetValid}
                  />
                )}{' '}
                <div className="grid gap-2">
                  <Label htmlFor="doctor-position">직책</Label>
                  <Select value={position} onValueChange={setPosition} disabled={busy}>
                    <SelectTrigger id="doctor-position" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">미선택</SelectItem>
                      {positions.map((p, index) => (
                        <SelectItem key={p.id} value={p.id}>
                          <PositionBadge name={p.name} color={p.color} />
                          {positions.some((other) => other.id !== p.id && other.name === p.name) && (
                            <span className="text-xs text-cm-muted-foreground">직책 {index + 1}</span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="position_id" value={position === 'none' ? '' : position} />
                </div>
                {edit && relations && (
                  <Choices
                    label="구분"
                    options={qualifications}
                    createOption={async name=>{
                      const f=new FormData();
                      f.set('kind','qualification');f.set('name',name);f.set('color','#2563eb');
                      const res=await saveDoctorLookup(f);
                      return res.place?.id?{id:res.place.id}:{message:res.message||'등록하지 못했습니다.'};
                    }}
                    values={relations.qualifications}
                    busy={busy || blocked}
                    onChange={(v) => setRelations({ ...relations, qualifications: v })}
                  />
                )}
                {(
                  [
                    { key: 'name', label: '이름', required: true },
                    { key: 'english_name', label: '영문 이름', required: false },
                  ] as const
                ).map((f) => (
                  <div className="grid gap-2" key={f.key}>
                    <Label htmlFor={`doctor-${f.key}`}>{f.label}</Label>
                    <Input
                      id={`doctor-${f.key}`}
                      name={f.key}
                      defaultValue={edit?.[f.key] ?? ''}
                      required={f.required}
                      maxLength={120}
                      readOnly={busy}
                    />
                  </div>
                ))}
                <div className="grid gap-2">
                  <Label htmlFor="doctor-slug">Slug</Label>
                  <Input
                    id="doctor-slug"
                    name="slug"
                    defaultValue={edit?.slug ?? ''}
                    required
                    maxLength={120}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    readOnly={busy}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="doctor-status">상태</Label>
                  <Select value={status} onValueChange={setStatus} disabled={busy || !edit}>
                    <SelectTrigger id="doctor-status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">작성 중</SelectItem>
                      <SelectItem value="active">재직</SelectItem>
                      <SelectItem value="retired">퇴사</SelectItem>
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="status" value={status} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="doctor-intro">소개 문구</Label>
                  <Textarea
                    id="doctor-intro"
                    name="introduction"
                    defaultValue={edit?.introduction ?? ''}
                    maxLength={2000}
                    readOnly={busy}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="doctor-description">상세 소개</Label>
                  <Textarea
                    id="doctor-description"
                    name="description"
                    defaultValue={edit?.description ?? ''}
                    maxLength={20000}
                    readOnly={busy}
                  />
                </div>
                {edit && relations && (
                  <RelationFields
                    presentations={presentations}
                    data={relations}
                    setData={setRelations}
                    catalog={catalog}
                    specialties={specialties}
                    busy={busy || blocked}
                  />
                )}{' '}
                <fieldset className="grid gap-3">
                  <legend className="mb-2 text-sm font-medium">미디어 · 유튜브 (선택)</legend>
                  {['메인 영상','추가 영상 1','추가 영상 2','추가 영상 3'].map((label,i)=>(
                    <div key={i} className="grid gap-2">
                      <Label htmlFor={'video-'+i}>{label}</Label>
                      <Input id={'video-'+i} name={'video_'+i} type="url" readOnly={busy}
                        placeholder="https://youtu.be/…" maxLength={2048}
                        defaultValue={edit?.youtube_ids?.[i]?'https://youtu.be/'+edit.youtube_ids[i]:''}/>
                    </div>
                  ))}
                </fieldset>
                {blocked && (
                  <p role="alert" className="text-sm text-red-600">
                    창을 닫고 최신 정보를 다시 확인해 주세요.
                  </p>
                )}
                <DialogFooter>
                  <AdminSaveButton
                    disabled={busy || blocked || !assetValid || (status === 'active' && position === 'none')}
                  >
                    {' '}
                    {busy && <Spinner />}저장
                  </AdminSaveButton>
                </DialogFooter>
              </AdminEditForm>
            )}
          </AdminEditDialogContent>
        </Dialog>
      )}
      <AlertDialog
        open={retire !== null}
        onOpenChange={(v) => {
          if (!v) setRetire(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>퇴사 처리</AlertDialogTitle>
            <AlertDialogDescription>
              {String(retire?.get('name') ?? '')} 의료진을 퇴사 처리하면 관리자 목록에서 제외됩니다. 기존
              데이터와 관계는 보존되며 관리자 화면에서 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={() => {
                if (retire) {
                  const form = retire;
                  for (const k of ['profile', 'motion']) {
                    form.delete(`asset_${k}`);
                    form.delete(`remove_${k}`);
                  }
                  setRetire(null);
                  void run(async () => {
                    const result = await saveDoctor(form);
                    if (result.ok) setHidden((prev) => [...prev, String(form.get('id'))]);
                    return result;
                  }, true);
                }
              }}
            >
              퇴사 처리
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
