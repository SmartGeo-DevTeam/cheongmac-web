'use client';
import {useState,useTransition} from 'react';
import {findClinicians} from '@/app/_lib/admin/common/consultation/actions';
import type {DoctorChoice} from '@/app/_lib/admin/common/consultation/queries.server';
import DoctorLink from '@/app/_ui/admin/members/doctor-link';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
type Results=Awaited<ReturnType<typeof findClinicians>>;
export default function Accounts({initial,choices}:{initial:Results;choices:DoctorChoice[]}){
 const [busy,start]=useTransition(),[results,set]=useState<Results|undefined>(),[email,search]=useState('');
 const rows=results===undefined?initial:results?.filter(r=>r.mail?.toLowerCase()===email);
 return <section className="space-y-4 text-sm">
 <p>연결된 계정은 담당 상담을 열람하고 답변할 수 있습니다. 본인 확인을 마친 회원의 가입 이메일을 정확히 입력하세요.</p>
 <form className="flex gap-2" onSubmit={e=>{e.preventDefault();const value=String(new FormData(e.currentTarget).get('email')).trim().toLowerCase();
 start(async()=>{search(value);set(await findClinicians(value).catch(()=>null))})}}>
 <Input required className="max-w-sm" type="email" name="email" placeholder="가입 이메일"/><Button disabled={busy}>회원 찾기</Button>
 <Button type="reset" variant="outline" disabled={busy} onClick={()=>set(undefined)}>연결 목록</Button></form>
 <div className="divide-y rounded-lg border">{rows?.map(r=><div key={r.account} className="flex items-center justify-between gap-2 p-3">
 {r.mail||r.account}<DoctorLink member={{id:r.account,email:r.mail}} choices={choices}/></div>)}
 {!rows?.length&&<p className="p-5 text-center">{!rows?'회원 조회에 실패했습니다.':results?'인증된 회원을 찾을 수 없습니다.':'연결된 계정이 없습니다.'}</p>}</div></section>
}
