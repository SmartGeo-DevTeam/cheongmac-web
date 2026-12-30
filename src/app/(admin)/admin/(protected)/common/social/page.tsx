import IntroductionTable from '@/app/_components/admin/introduction-table';
import {adminEntries} from '@/app/_lib/admin/common/introduction/queries.server';

export default async function Page(){
 return <IntroductionTable section="social" rows={await adminEntries('social')}/>;
}
