import OrganizationTable from '@/app/_components/admin/organization-table';
import {listOrganizations} from '@/app/_lib/admin/common/organizations/queries.server';
export default async function Page(){
 return <OrganizationTable press={true} rows={await listOrganizations(true)}/>;
}
