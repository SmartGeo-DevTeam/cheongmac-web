import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {readInfo} from '@/app/_lib/hospital/queries.server';
import {InfoForm} from '@/app/_ui/admin/common/hospital/manager';

export default async function Page(){
 await requireAdmin();
 return <InfoForm entry={await readInfo()}/>;
}
