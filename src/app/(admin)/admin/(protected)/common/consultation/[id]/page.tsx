import {adminDetail} from '@/app/_lib/admin/common/consultation/queries.server';
import {notFound} from 'next/navigation';
import Detail from '@/app/_ui/admin/common/consultation/detail';
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[1-9][0-9]*$/.test(id))notFound();
 const item=await adminDetail(Number(id));
 if(!item)notFound();
 return <Detail item={item}/>;
}
