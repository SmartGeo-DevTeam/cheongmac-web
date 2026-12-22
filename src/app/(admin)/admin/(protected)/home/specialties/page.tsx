import { listSpecialties } from '@/app/_lib/admin/common/specialties/queries.server';
import HomeSpecialtySection from '@/app/_ui/admin/home/specialties/section';
export default async function Page(){return <HomeSpecialtySection rows={(await listSpecialties()).filter(r=>r.parent_id&&/^\/(vascular|general)\//.test(r.href))}/>;}
