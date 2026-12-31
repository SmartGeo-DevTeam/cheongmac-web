'use client';
import {useState,useTransition} from 'react';
import {Button} from '@/app/_components/shadcn/button';
import {requestAccess} from '@/app/_lib/admin/members/actions';
export default function RequestButton({requested}:{requested:boolean}){
 const [sent,setSent]=useState(requested);
 const [loading,start]=useTransition();
 const [failed,setFailed]=useState(false);
 if(sent||requested)return <p role="status" className="text-sm">권한 요청이 접수되었습니다. 최고 관리자 승인 후 다시 로그인해 주세요.</p>;
 return <><Button className="w-full" disabled={loading} onClick={()=>start(async()=>{
  try{setFailed(false);if(await requestAccess())setSent(true);else setFailed(true)}
  catch{setFailed(true)}
 })}>{loading?'요청 중…':'권한 요청'}</Button>
 {failed&&<p role="alert">요청에 실패했습니다. 다시 로그인해 주세요.</p>}</>
}
