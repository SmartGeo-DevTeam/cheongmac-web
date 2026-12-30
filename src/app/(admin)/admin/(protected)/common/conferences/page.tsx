import AcademicTable from '@/app/_components/admin/academic-table';
import {adminAcademics,academicDoctors} from '@/app/_lib/admin/common/academics/queries.server';

export default async function Page(){
 const [rows,doctors]=await Promise.all([adminAcademics("conferences"),academicDoctors()]);
 return <AcademicTable section="conferences" rows={rows} doctors={doctors}/>;
}
