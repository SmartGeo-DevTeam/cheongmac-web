'use client';
import AdminEditDialogContent from '@/app/_components/admin/edit-dialog-content';
import AdminEditForm from '@/app/_components/admin/edit-form';
import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from '@/app/_components/shadcn/sonner';
import { Alert, AlertTitle, AlertDescription } from '@/app/_components/shadcn/alert';
import PopupTable from './data-table';
import PopupFields from './popup-fields';
import { useRouter } from 'next/navigation';
import type { HomePopup } from '@/app/_types/admin/home-popup';
import { mutatePopup } from '@/app/_lib/admin/home/popups/actions';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Textarea } from '@/app/_components/shadcn/textarea';
import { Label } from '@/app/_components/shadcn/label';
import { Switch } from '@/app/_components/shadcn/switch';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/app/_components/shadcn/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/app/_components/shadcn/alert-dialog';
function PopupError({message}:{message:string}) {
 return <Alert className="group/alert grid-cols-1 gap-0.5 border-[#fde68a] bg-[#fffbeb] px-2.5 py-2 text-left text-[#78350f] has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 [&>svg]:row-span-2 dark:border-[#78350f] dark:bg-[#451a03] dark:text-[#fffbeb]"><TriangleAlert aria-hidden="true"/><AlertTitle className="line-clamp-none min-h-0 tracking-normal">요청 실패</AlertTitle><AlertDescription className="block text-balance text-cm-muted-foreground md:text-pretty">{message}</AlertDescription></Alert>;
}
export default function PopupSection({rows}:{rows:HomePopup[]}) {
 const router=useRouter(); const [edit,setEdit]=useState<HomePopup|null|undefined>(undefined); const [remove,setRemove]=useState<HomePopup|null>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [active,setActive]=useState(false);
 const activationBlocked = rows.filter(r => r.is_active && r.id !== edit?.id).length >= 3;
 function warnActivation() {
  toast.warning('활성화할 수 없습니다.', { id: 'home-popup-active-limit', description: '활성 팝업은 최대 3개입니다. 다른 팝업을 비활성화한 후 다시 시도해 주세요.' });
 }
 function changeActive(next: boolean) {
  if (next && activationBlocked) { warnActivation(); return; }
  setActive(next);
 }
 function open(row:HomePopup|null){setError('');setActive(row?.is_active??false);setEdit(row);}
 async function submit(form:FormData){if(form.get('operation')==='save' && form.get('is_active')==='on' && !edit?.is_active && activationBlocked){warnActivation();return;}setBusy(true);setError('');try{const result=await mutatePopup(form);if(!result.ok){setError(result.message??'오류');return;}setEdit(undefined);setRemove(null);router.refresh();}catch{setError('요청에 실패했습니다.');}finally{setBusy(false);}}
 return <section className="min-w-0"><Toaster/><div className="flex items-center justify-between gap-4"><h1 className="text-2xl font-semibold">팝업 배너</h1><Button onClick={()=>open(null)}>등록</Button></div><PopupTable rows={rows} onEdit={open} onDelete={row=>{setError('');setRemove(row);}}/>
 <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)setEdit(undefined);}}><AdminEditDialogContent><DialogHeader><DialogTitle>팝업 배너 {edit?'수정':'등록'}</DialogTitle><DialogDescription>본문은 한 줄씩 입력하세요.</DialogDescription></DialogHeader><AdminEditForm key={edit?.id??'new'} onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget));}}><input type="hidden" name="operation" value="save"/><input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/><PopupFields row={edit??null} field="range"/>{([{name:'link_url',label:'이동 경로',value:edit?.link_url??'/',max:500}]).map(f=><div key={f.name} className="grid gap-1"><Label htmlFor={f.name}>{f.label}</Label><Input id={f.name} name={f.name} defaultValue={f.value} maxLength={f.max} type="text" required/></div>)}<PopupFields row={edit??null} field="color"/>{([{name:'icon',label:'아이콘',value:edit?.icon??'➕',max:32},{name:'title',label:'제목',value:edit?.title??'',max:120}]).map(f=><div key={f.name} className="grid gap-1"><Label htmlFor={f.name}>{f.label}</Label><Input id={f.name} name={f.name} defaultValue={f.value} maxLength={f.max} type="text" required/></div>)}<div className="grid gap-1"><Label htmlFor="lines">본문</Label><Textarea id="lines" name="lines" defaultValue={edit?.lines.join('\n')??''} required/></div>{active&&<div className="grid gap-1"><Label htmlFor="sort_order">순서</Label><Input id="sort_order" name="sort_order" type="number" min={1} max={rows.filter(r=>r.is_active).length+(edit?.is_active?0:1)} defaultValue={edit?.sort_order??rows.filter(r=>r.is_active).length+1} required/></div>}<div className="flex min-h-9 items-center space-x-2"><Switch id="active" checked={active} onCheckedChange={changeActive} disabled={busy}/><Label htmlFor="active">활성화</Label><input type="hidden" name="is_active" value={active?'on':'off'}/></div>{error&&<PopupError message={error}/>}<DialogFooter><Button type="submit" disabled={busy}>저장</Button></DialogFooter></AdminEditForm></AdminEditDialogContent></Dialog>
 <AlertDialog open={!!remove} onOpenChange={v=>{if(!v&&!busy)setRemove(null);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>팝업 배너 삭제</AlertDialogTitle><AlertDialogDescription>{remove?.title} 배너를 삭제하시겠습니까?</AlertDialogDescription></AlertDialogHeader>{error&&<PopupError message={error}/>}<AlertDialogFooter><AlertDialogCancel disabled={busy}>취소</AlertDialogCancel><Button variant="destructive" disabled={busy} onClick={()=>{if(!remove)return;const f=new FormData();f.set('operation','delete');f.set('id',remove.id);f.set('updated_at',remove.updated_at);void submit(f);}}>삭제</Button></AlertDialogFooter></AlertDialogContent></AlertDialog></section>;
}
