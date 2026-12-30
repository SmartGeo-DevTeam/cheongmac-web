import AcademicTable from '@/app/_components/admin/academic-table';
import {adminAcademics} from '@/app/_lib/admin/common/academics/queries.server';

export default async function Page(){
 return <AcademicTable section="collaboration" rows={await adminAcademics('collaboration')}/>;
}
