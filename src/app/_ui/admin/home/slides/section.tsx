'use client';
import AdminEditDialogContent from '@/app/_components/admin/edit-dialog-content';
import AdminEditForm, { AdminSaveButton } from '@/app/_components/admin/edit-form';
import ImageFileField from '@/app/_components/admin/image-file-field';
import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/app/_components/shadcn/alert';
import SlideTable from './data-table';
import { useRouter } from 'next/navigation';
import type { HomeSlide } from '@/app/_types/admin/home-slide';
import { mutateSlide } from '@/app/_lib/admin/home/slides/actions';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/app/_components/shadcn/select';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Textarea } from '@/app/_components/shadcn/textarea';
import { Label } from '@/app/_components/shadcn/label';
import { Switch } from '@/app/_components/shadcn/switch';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/app/_components/shadcn/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/app/_components/shadcn/alert-dialog';
function SlideError({message}:{message:string}) {
 return <Alert className="group/alert grid-cols-1 gap-0.5 border-[#fde68a] bg-[#fffbeb] px-2.5 py-2 text-left text-[#78350f] has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 [&>svg]:row-span-2 dark:border-[#78350f] dark:bg-[#451a03] dark:text-[#fffbeb]"><TriangleAlert aria-hidden="true"/><AlertTitle className="line-clamp-none min-h-0 tracking-normal">요청 실패</AlertTitle><AlertDescription className="block text-balance text-cm-muted-foreground md:text-pretty">{message}</AlertDescription></Alert>;
}
export default function SlideSection({rows}:{rows:HomeSlide[]}) {
 const router=useRouter(); const [edit,setEdit]=useState<HomeSlide|null|undefined>(undefined); const [remove,setRemove]=useState<HomeSlide|null>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [active,setActive]=useState(false);
 const [actionType,setActionType]=useState<'macgpt'|'link'>('link');
 function changeActive(next:boolean){setActive(next);}
 function open(row:HomeSlide|null){setError('');setActionType(row?.action_type??'link');setActive(row?.is_active??false);setEdit(row);}
 async function submit(form:FormData){setBusy(true);setError('');try{const result=await mutateSlide(form);if(!result.ok){setError(result.message??'오류');return;}setEdit(undefined);setRemove(null);router.refresh();}catch{setError('요청에 실패했습니다.');}finally{setBusy(false);}}
 return <section className="min-w-0"><div className="flex items-center justify-between gap-4"><h1 className="text-2xl font-semibold">메인 슬라이드</h1><Button onClick={()=>open(null)}>등록</Button></div><SlideTable rows={rows} onEdit={open} onDelete={row=>{setError('');setRemove(row);}}/>
 <Dialog open={edit!==undefined} onOpenChange={v=>{if(!v&&!busy)setEdit(undefined);}}><AdminEditDialogContent><DialogHeader><DialogTitle>메인 슬라이드 {edit?'수정':'등록'}</DialogTitle><DialogDescription>설명은 한 줄씩 입력하세요.</DialogDescription></DialogHeader><AdminEditForm requireChange={!!edit} key={edit?.id??'new'} onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget));}}><input type="hidden" name="operation" value="save"/><input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/><ImageFileField kind="desktop" label="PC 배경 이미지" path={edit?.desktop_asset_path??''}/><ImageFileField kind="mobile" label="모바일 배경 이미지" path={edit?.mobile_asset_path??''}/>{([{name:'title',label:'제목',value:edit?.title??'',max:120},{name:'title_highlight',label:'강조 제목',value:edit?.title_highlight??'',max:120}]).map(f=><div key={f.name} className="grid gap-1"><Label htmlFor={f.name}>{f.label}</Label><Input id={f.name} name={f.name} defaultValue={f.value} maxLength={f.max} required/></div>)}<div className="grid gap-1"><Label htmlFor="description_lines">설명</Label><Textarea id="description_lines" name="description_lines" defaultValue={edit?.description_lines.join('\n')??''} required/></div><div className="grid gap-1"><Label htmlFor="action_type">버튼 동작</Label><Select value={actionType} onValueChange={v=>setActionType(v as 'macgpt'|'link')}><SelectTrigger id="action_type"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="macgpt">맥GPT 실행</SelectItem><SelectItem value="link">링크 이동</SelectItem></SelectContent></Select><input type="hidden" name="action_type" value={actionType}/></div>{actionType==='link'&&<div className="grid gap-1"><Label htmlFor="link_url">이동 경로</Label><Input id="link_url" name="link_url" defaultValue={edit?.link_url??'/'} required maxLength={500}/></div>}{([{name:'action_label',label:'버튼 명칭',value:edit?.action_label??'',max:120}]).map(f=><div key={f.name} className="grid gap-1"><Label htmlFor={f.name}>{f.label}</Label><Input id={f.name} name={f.name} defaultValue={f.value} maxLength={f.max} required/></div>)}<input type="hidden" name="sort_order" value={edit?.sort_order??rows.filter(r=>r.is_active).length+1}/><div className="flex min-h-9 items-center space-x-2"><Switch id="active" checked={active} onCheckedChange={changeActive} disabled={busy}/><Label htmlFor="active">활성화</Label><input type="hidden" name="is_active" value={active?'on':'off'}/></div>{error&&<SlideError message={error}/>}<DialogFooter><AdminSaveButton disabled={busy}>저장</AdminSaveButton></DialogFooter></AdminEditForm></AdminEditDialogContent></Dialog>
 <AlertDialog open={!!remove} onOpenChange={v=>{if(!v&&!busy)setRemove(null);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>메인 슬라이드 삭제</AlertDialogTitle><AlertDialogDescription>{remove?.title} 슬라이드를 삭제하시겠습니까?</AlertDialogDescription></AlertDialogHeader>{error&&<SlideError message={error}/>}<AlertDialogFooter><AlertDialogCancel disabled={busy}>취소</AlertDialogCancel><Button variant="destructive" disabled={busy} onClick={()=>{if(!remove)return;const f=new FormData();f.set('operation','delete');f.set('id',remove.id);f.set('updated_at',remove.updated_at);void submit(f);}}>삭제</Button></AlertDialogFooter></AlertDialogContent></AlertDialog></section>;
}
