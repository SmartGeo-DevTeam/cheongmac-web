import Answer from './answer';
import Link from 'next/link';
import RichBody from '@/app/_components/common/rich-body';
import type {Row} from '@/app/_lib/admin/common/consultation/queries.server';
type Detail=Row&{responder:string|null;question:object;answer:object|null;phone:string;birth:string;wants_call:boolean;attachment:string};
export default function Detail({item:r}:{item:Detail}){
 return <article className="mx-auto w-full max-w-4xl space-y-6">
 <Link href="/admin/common/consultation">← 의학 상담 목록</Link>
 <h1 className="text-2xl font-bold">{r.title}</h1>
 <p>{r.is_public?'공개':'비공개'} · {r.author} · {r.phone} · {r.birth} · {r.wants_call?'전화 상담 희망':'전화 상담 미신청'}</p>
 <section className="rounded-xl border p-5"><h2 className="font-bold">질문</h2><RichBody body={r.question}/>
 {r.attachment&&<img src={r.is_demo?r.attachment:'/api/community/consultation/'+r.id} alt="상담 첨부" className="mt-5 max-h-96"/>}</section>
 {r.responder?<Answer key={r.updated_at} id={r.id} version={r.updated_at} name={r.responder} initial={r.answer?JSON.stringify(r.answer):undefined}/>:
 <section className="rounded-xl border p-5"><h2 className="font-bold">의료진 답변</h2>
 {r.answer?<RichBody body={r.answer}/>:<p className="mt-3 text-sm">{r.is_demo?'예시 상담입니다.':!r.doctor_id?'상담 목록에서 담당 의료진을 먼저 배정하세요.':'담당 의료진에 연결된 계정으로만 답변할 수 있습니다.'}</p>}</section>}
 </article>
}
