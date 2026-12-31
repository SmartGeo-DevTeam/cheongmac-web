import FeeManager from '@/app/_ui/admin/common/non-covered-fees/manager';
import {feeCatalog} from '@/app/_lib/admin/common/catalog/queries.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';

export default async function Page(){
 await requireAdmin();
 return <FeeManager sections={await feeCatalog()}/>;
}
