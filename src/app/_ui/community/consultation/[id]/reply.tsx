'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Editor from '@/app/_components/admin/content-editor';
import {reply} from '@/app/_lib/admin/common/consultation/actions';
export default function Reply({id,name,version,initial}:{id:number;name:string;version:string;initial?:string}){
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[open,setOpen]=useState(!initial);
 const router=useRouter();
 if(!open)return <button className="mt-6 rounded-full border px-6 py-3" onClick={()=>setOpen(true)}>답변 수정</button>;
 return <form className="mt-8 grid min-w-0 gap-4" onSubmit={async e=>{
  e.preventDefault();setBusy(true);
  try{
   const res=await reply(id,version,new FormData(e.currentTarget));
   setMsg(res.message);
   if(res.ok){setOpen(false);router.refresh()}
  }catch{setMsg('답변 저장 여부를 확인하세요.')}finally{setBusy(false)}
 }}>
 <h3 className="text-xl font-bold">{name} 의료진 답변</h3>
 <Editor initial={initial} onReady={setReady}/>
 <p role="status">{msg}</p><button disabled={busy||!ready} className="justify-self-end rounded-full bg-green-900 px-6 py-3 text-white disabled:opacity-50">답변 저장</button>
 </form>
}
