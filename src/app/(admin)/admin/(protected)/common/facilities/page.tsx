import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {tour} from '@/app/_lib/hospital/queries.server';
import {TourManager} from '@/app/_ui/admin/common/hospital/manager';

export default async function Page(){
 await requireAdmin();
 return <TourManager board="facilities" data={await tour()}/>;
}
