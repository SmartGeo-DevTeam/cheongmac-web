import CatalogTable from '@/app/_components/admin/catalog-table';
import {catalog} from '@/app/_lib/admin/common/catalog/queries.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
export default async function Page(){
 await requireAdmin();
 return <CatalogTable kind="equipment" rows={await catalog('equipment')}/>;
}
