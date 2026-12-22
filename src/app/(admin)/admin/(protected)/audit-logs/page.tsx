import { listAuditHistory } from '@/app/_lib/admin/audit/queries.server';
import AuditHistory from '@/app/_ui/admin/audit/history';
function date(value:unknown):string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000')) return '';
 const d=new Date(value+'T00:00:00Z'); return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value?value:'';
}
export default async function Page({searchParams}:{searchParams:Promise<{page?:string;q?:string;from?:string;to?:string;target?:string}>}) {
 const params=await searchParams; const raw=Number(params.page??1); const page=Number.isSafeInteger(raw)&&raw>0&&raw<=1000000?raw:1;
 const from=date(params.from),to=date(params.to); const valid=from&&to&&from<=to;
 const filters={target:typeof params.target==='string'?params.target.trim().slice(0,128):'',q:typeof params.q==='string'?params.q.trim().slice(0,254):'',from:valid?from:'',to:valid?to:''};
 const data=await listAuditHistory(page,filters); return <AuditHistory key={JSON.stringify(filters)} {...data} filters={filters}/>;
}
