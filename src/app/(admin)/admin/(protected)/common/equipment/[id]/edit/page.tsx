import EquipmentForm from '@/app/_ui/admin/common/equipment/form';
import {catalog} from '@/app/_lib/admin/common/catalog/queries.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {notFound} from 'next/navigation';
export default async function Page({params}:{params:Promise<{id:string}>}){
 await requireAdmin();
 const {id}=await params;
 const row=(await catalog('equipment')).find(r=>r.id===id);
 if(!row)notFound();
 return <EquipmentForm row={row} order={row.sort_order}/>;
}
