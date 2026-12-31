'use client';
import {useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Dialog,DialogTrigger,DialogTitle,DialogHeader,DialogDescription,DialogFooter} from '@/app/_components/shadcn/dialog';
import EditContent from '@/app/_components/admin/edit-dialog-content';
import type {Member} from '@/app/_types/admin/member';
import {saveAccountName} from '@/app/_lib/admin/members/actions';

export default function NameDialog({member}:{member:Member}){
 const [open,setOpen]=useState(false);
 const [error,setError]=useState('');
 const [pending,start]=useTransition();
 const router=useRouter();
 return <Dialog open={open} onOpenChange={value=>{if(!pending){setOpen(value);setError('')}}}>
  <DialogTrigger asChild><Button size="sm" variant="outline">수정</Button></DialogTrigger>
  <EditContent>
   <DialogHeader><DialogTitle>관리자 계정 수정</DialogTitle><DialogDescription>{member.email}</DialogDescription></DialogHeader>
   <form className="grid gap-5" onSubmit={event=>{
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    start(async()=>{
     try{
      const result=await saveAccountName(form);
      if(!result.ok){setError(result.message);return}
      setOpen(false);router.refresh();
     }catch{setError('저장 결과를 확인해 주세요.')}
    });
   }}>
    <input type="hidden" name="id" value={member.id}/>
    <input type="hidden" name="updated_at" value={member.updated_at}/>
    <label className="grid gap-2 text-sm font-medium">사용자 이름<Input name="name" maxLength={60} defaultValue={member.display_name??''}/></label>
    {error&&<p role="alert" className="text-sm text-cm-destructive">{error}</p>}
    <DialogFooter><Button disabled={pending} type="submit">{pending?'저장 중…':'저장'}</Button></DialogFooter>
   </form>
  </EditContent>
 </Dialog>
}
