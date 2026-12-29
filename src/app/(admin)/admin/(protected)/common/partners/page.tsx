import OrganizationTable from '@/app/_components/admin/organization-table';
import {listOrganizations,partnerKinds} from '@/app/_lib/admin/common/organizations/queries.server';
export default async function Page(){
 return <OrganizationTable press={false} rows={await listOrganizations(false)} kinds={await partnerKinds()}/>;
}
