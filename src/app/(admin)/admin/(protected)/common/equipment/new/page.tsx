import EquipmentForm from '@/app/_ui/admin/common/equipment/form';
import {catalog} from '@/app/_lib/admin/common/catalog/queries.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
export default async function Page(){
 await requireAdmin();
 const rows=await catalog('equipment');
 return <EquipmentForm order={(rows.at(-1)?.sort_order??0)+1}/>;
}
