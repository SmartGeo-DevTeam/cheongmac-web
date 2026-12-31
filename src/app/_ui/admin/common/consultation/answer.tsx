'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Editor from '@/app/_components/admin/content-editor';
import {Button} from '@/app/_components/shadcn/button';
import {adminReply} from '@/app/_lib/admin/common/consultation/actions';

export default function Answer({id,version,initial,name}:{id:number;version:string;initial?:string;name:string}){
 const router=useRouter();
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 return <form className="grid min-w-0 gap-5 rounded-xl border bg-cm-card p-5" onSubmit={async e=>{
  e.preventDefault();
  if(!ready||busy)return;
  setBusy(true);
  try{
   const result=await adminReply(id,version,new FormData(e.currentTarget));
   setMessage(result.message);
   if(result.ok){router.push('/admin/common/consultation');router.refresh()}
  }catch{setMessage('저장 여부를 다시 확인하세요.')}finally{setBusy(false)}
 }}>
 <h2 className="text-lg font-semibold">답변 · {name}</h2>
 <Editor initial={initial} onReady={setReady}/>
 <div className="flex items-center justify-between gap-4"><p role="status">{message}</p>
 <Button disabled={!ready||busy}>{busy?'저장 중…':initial?'답변 수정':'답변 저장'}</Button></div>
 </form>
}
