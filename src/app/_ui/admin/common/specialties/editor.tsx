"use client";
import AdminEditForm, { AdminSaveButton } from '@/app/_components/admin/edit-form';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/app/_components/shadcn/button';
import { Input } from '@/app/_components/shadcn/input';
import { Switch } from '@/app/_components/shadcn/switch';
import { Label } from '@/app/_components/shadcn/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/app/_components/shadcn/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/app/_components/shadcn/select';
import { checkSpecialtyRoute, saveSpecialty } from '@/app/_lib/admin/common/specialties/actions';
import type { Specialty } from '@/app/_types/admin/specialty';
export default function SpecialtyEditor({rows,item}:{rows:Specialty[];item?:Specialty}) {
 const router=useRouter(); const [open,setOpen]=useState(false); const [busy,setBusy]=useState(false);
 const [parent,setParent]=useState(item?.parent_id??''); const [active,setActive]=useState(item?.is_published??false);
 const [href,setHref]=useState(item?.href??'');
 const [checking,setChecking]=useState(false);
 const [verified,setVerified]=useState<string|null>(null);
 const [routeMessage,setRouteMessage]=useState('');
 const reset=()=>{setHref(item?.href??'');setVerified(null);setRouteMessage('');setParent(item?.parent_id??'');setActive(item?.is_published??false);};
 const hasChildren=!!item&&rows.some(r=>r.parent_id===item.id);
 const parents=rows.filter(r=>r.id!==item?.id && (!r.parent_id || (!rows.find(p=>p.id===r.parent_id)?.parent_id && !rows.some(c=>c.parent_id===item?.id))) && r.parent_id!==item?.id);
 return <Dialog open={open} onOpenChange={v=>{if(busy||checking)return;if(v)reset();setOpen(v);}}><DialogTrigger asChild><Button size="sm" variant={item?'outline':'default'} className={item?'bg-white hover:bg-gray-50':undefined}>{item?'수정':'등록'}</Button></DialogTrigger><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>메뉴 {item?'수정':'등록'}</DialogTitle><DialogDescription>비활성화하면 데이터는 보존됩니다.</DialogDescription></DialogHeader>
 <AdminEditForm requireChange={!!item} onSubmit={async e=>{e.preventDefault();if(busy||checking||verified!==href.trim())return;const form=new FormData(e.currentTarget);if(item&&!item.parent_id)form.set('href',item.href);form.set('parent_id',parent);form.set('is_active',String(active));form.set('is_published',String(active));form.set('show_in_navigation',String(active));form.set('show_on_home',String(!!item?.show_on_home&&active));if(item?.home_order)form.set('home_order',String(item.home_order));setBusy(true);try{const result=await saveSpecialty(form);if(!result.ok){toast.error(result.message);return;}toast.success('저장했습니다.');setOpen(false);router.refresh();}catch{toast.error('저장 요청에 실패했습니다.');}finally{setBusy(false);}}}>
 <input type="hidden" name="parent_id" value={parent}/><input type="hidden" name="is_active" value={String(active)}/><input type="hidden" name="id" value={item?.id??''}/><input type="hidden" name="updated_at" value={item?.updated_at??''}/>
 <Label className="grid gap-2">메뉴명<Input name="name" defaultValue={item?.name} required maxLength={120}/></Label>
 <div className="grid gap-2"><Label>상위 분류</Label><Select value={parent||'root'} onValueChange={v=>setParent(v==='root'?'':v)} disabled={!!item&&!item.parent_id}><SelectTrigger className="w-full" aria-label="상위 분류"><SelectValue/></SelectTrigger><SelectContent>{(!item||!item.parent_id)&&<SelectItem value="root">최상위 분류</SelectItem>}{parents.map(r=><SelectItem key={r.id} value={r.id}>{r.name} ({r.href})</SelectItem>)}</SelectContent></Select></div>
 <div className="grid gap-2"><Label htmlFor="specialty-href">이동 경로</Label><div className="flex gap-2"><Input id="specialty-href" name="href" value={href} onChange={e=>{setHref(e.target.value);setVerified(null);setRouteMessage('');}} required disabled={busy||checking|| (!!item&&!item.parent_id)} placeholder="/vascular/venous/example"/><Button type="button" variant="outline" disabled={busy||checking||!href.trim()} onClick={async()=>{setChecking(true);setVerified(null);setRouteMessage('');try{const result=await checkSpecialtyRoute(href.trim());setVerified(result.ok?href.trim():null);setRouteMessage(result.ok?'정상 페이지를 확인했습니다.':result.message??'경로 확인에 실패했습니다.');}catch{setRouteMessage('경로 확인에 실패했습니다.');}finally{setChecking(false);}}}>{checking?'확인 중...':'경로 확인'}</Button></div><p role="status" className="text-xs text-cm-muted-foreground">{routeMessage||'실제 페이지를 확인한 후 저장할 수 있습니다.'}</p></div>
 
 <Label className="flex items-center gap-2"><Switch checked={active} onCheckedChange={setActive} disabled={hasChildren}/> {hasChildren?"하위 메뉴 상태에 따라 자동 활성화":"활성화 (페이지 공개 및 Header 노출)"}</Label>
 <DialogFooter><Button type="button" variant="outline" disabled={busy||checking} onClick={()=>setOpen(false)}>취소</Button><AdminSaveButton disabled={busy||checking||verified!==href.trim()}>{busy?'저장 중...':'저장'}</AdminSaveButton></DialogFooter></AdminEditForm></DialogContent></Dialog>;
}
