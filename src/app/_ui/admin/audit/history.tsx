"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import DateRangePicker from '@/app/_components/admin/date-range-picker';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/app/_components/shadcn/select';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem } from '@/app/_components/shadcn/dropdown-menu';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationEllipsis } from '@/app/_components/shadcn/pagination';
import AuditChangeDetail from './change-detail';
import { Badge } from '@/app/_components/shadcn/badge';
import Link from 'next/link';
import type { AuditRow } from '@/app/_lib/admin/audit/queries.server';
import { Table,TableHeader,TableBody,TableRow,TableHead,TableCell } from '@/app/_components/shadcn/table';
import { Button } from '@/app/_components/shadcn/button';
const names:Record<string,string>={specialties:'메뉴',home_specialties:'진료분야',admin_users:'회원 관리',home_cover_popups:'팝업 배너',home_hero_slides:'메인 슬라이드'};
const actions:Record<string,{label:string;variant:'green'|'blue'|'red'|'gray'|'sky'|'purple'|'outline'}>={INSERT:{label:'추가',variant:'green'},CREATE:{label:'추가',variant:'green'},UPDATE:{label:'수정',variant:'blue'},DELETE:{label:'삭제',variant:'red'},ACTIVATE:{label:'활성화',variant:'green'},DEACTIVATE:{label:'비활성화',variant:'gray'},REORDER:{label:'순서 변경',variant:'sky'},GRANT:{label:'권한 부여',variant:'purple'},REVOKE:{label:'권한 회수',variant:'purple'}};
const fmt=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'medium'});
const headings=['No.','변경 일시','작업 구분','작업 대상','변경자','상세 변경 내역'];
const localDate=(s:string)=>new Date(Number(s.slice(0,4)),Number(s.slice(5,7))-1,Number(s.slice(8,10)));
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export default function AuditHistory({rows,total,page,filters,targets,actors}:{rows:AuditRow[];total:number;page:number;targets:string[];actors:string[];filters:{q:string;from:string;to:string;target:string}}) {
 const router=useRouter(); const [q,setQ]=useState(filters.q); const [range,setRange]=useState<DateRange|undefined>(filters.from&&filters.to?{from:localDate(filters.from),to:localDate(filters.to)}:undefined);
 const [target,setTarget]=useState(filters.target);
 const [hidden,setHidden]=useState<string[]>([]);
 const last=Math.max(1,Math.ceil(total/10));
 const href=(n:number,f=filters)=>`/admin/audit-logs?${new URLSearchParams({page:String(n),q:f.q,from:f.from,to:f.to,target:f.target})}`;
 const pages=[...new Set([1,page-1,page,page+1,last].filter(n=>n>=1&&n<=last))].sort((a,b)=>a-b);
 return <section className="grid min-w-0 gap-6"><h1 className="text-2xl font-semibold">작업 히스토리</h1><p className="text-sm text-cm-muted-foreground">관리자 권한 및 콘텐츠 변경 기록 · 한국 시간 · 읽기 전용</p>
 <div className="min-w-0"><form className="flex flex-wrap items-center gap-2 py-4" onSubmit={e=>{e.preventDefault();router.push(href(1,{q:q.trim(),target,from:range?.from&&range.to?iso(range.from):'',to:range?.from&&range.to?iso(range.to):''}));}}>
 <div className="w-auto"><DateRangePicker id="audit-date-range" value={range} onChange={setRange} placeholder="기간 선택" clearLabel="기간 초기화" allowPast/></div><Select value={target ? `entity:${target}` : 'all'} onValueChange={v=>setTarget(v==='all'?'':v.slice(7))}><SelectTrigger className="h-8 w-auto min-w-36" aria-label="대상"><SelectValue placeholder="전체 대상"/></SelectTrigger><SelectContent><SelectItem value="all">전체 대상</SelectItem>{[...new Set([...targets,...(target?[target]:[])])].map(t=><SelectItem key={t} value={`entity:${t}`}>{names[t]??t}</SelectItem>)}</SelectContent></Select><Select value={q ? `actor:${q}` : 'all'} onValueChange={v=>setQ(v==='all'?'':v.slice(6))}><SelectTrigger size="sm" className="w-auto min-w-36" aria-label="변경자 이메일"><SelectValue placeholder="전체 변경자"/></SelectTrigger><SelectContent><SelectItem value="all">전체 변경자</SelectItem>{[...new Set([...actors,...(q?[q]:[])])].map(email=><SelectItem key={email} value={`actor:${email}`}>{email}</SelectItem>)}</SelectContent></Select><Button size="sm" type="submit" disabled={!!range?.from&&!range.to}>검색</Button><Button size="sm" variant="outline" type="button" onClick={()=>{setQ('');setTarget('');setRange(undefined);router.push(href(1,{q:'',from:'',to:'',target:''}));}}>초기화</Button>
 <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="outline" size="sm" className="ml-auto h-8">속성 <ChevronDown/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{headings.filter(h=>h!=='No.'&&h!=='상세 변경 내역').map(h=><DropdownMenuCheckboxItem key={h} checked={!hidden.includes(h)} onCheckedChange={v=>setHidden(prev=>v?prev.filter(x=>x!==h):[...prev,h])}>{h}</DropdownMenuCheckboxItem>)}</DropdownMenuContent></DropdownMenu></form>
 <div className="overflow-x-auto rounded-md border"><Table><TableHeader><TableRow>{headings.filter(h=>!hidden.includes(h)).map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map((r,i)=>{const action=actions[r.action.toUpperCase()]??{label:r.action,variant:'outline' as const};const cells=[`${(page-1)*10+i+1}.`,fmt.format(new Date(r.created_at)),<Badge key="badge" variant={action.variant}>{action.label}</Badge>,names[r.entity]??r.entity,r.actor_email??'확인 불가',<AuditChangeDetail key="detail" before={r.before_data} after={r.after_data} entity={names[r.entity]??r.entity}/> ];return <TableRow key={`${r.source}-${r.id}`}>{cells.map((cell,j)=>!hidden.includes(headings[j])&&<TableCell key={headings[j]}>{cell}</TableCell>)}</TableRow>})}{!rows.length&&<TableRow><TableCell colSpan={headings.length-hidden.length} className="h-24 text-center">기록이 없습니다.</TableCell></TableRow>}</TableBody></Table></div>
 <div className="flex flex-wrap items-center justify-end gap-2 py-4"><span className="flex-1 text-sm text-cm-muted-foreground">총 {total.toLocaleString('ko-KR')}건</span><Pagination className="mx-0 w-auto"><PaginationContent className="flex-wrap justify-end gap-1"><PaginationItem>{page>1?<Button asChild variant="outline" size="sm"><Link href={href(page-1)}>이전</Link></Button>:<Button disabled variant="outline" size="sm">이전</Button>}</PaginationItem>{pages.map((n,i)=><PaginationItem key={n} className="flex items-center">{i>0&&n-pages[i-1]>1&&<PaginationEllipsis/>}<PaginationLink href={href(n)} isActive={n===page} className="size-7">{n}</PaginationLink></PaginationItem>)}<PaginationItem>{page<last?<Button asChild variant="outline" size="sm"><Link href={href(page+1)}>다음</Link></Button>:<Button disabled variant="outline" size="sm">다음</Button>}</PaginationItem></PaginationContent></Pagination></div></div></section>;
}
