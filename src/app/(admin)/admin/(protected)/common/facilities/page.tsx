import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {tour} from '@/app/_lib/hospital/queries.server';
import {Directory} from '@/app/_ui/admin/common/hospital/manager';

export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){
 await requireAdmin();
 return <Directory tab={(await searchParams).tab} data={await tour()}/>;
}
