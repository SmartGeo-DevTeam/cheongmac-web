'use client';
import DeleteItem from './delete-item';
import { deleteCommon } from '@/app/_lib/admin/common/doctors/actions';
export default function DeleteDoctorItem({
  kind,
  row,
  label,
  count,
}: {
  kind: 'position' | 'career' | 'qualification' | 'presentation' | 'activity_type' | 'activity_place';
  row: { id: string; updated_at: string };
  label: string;
  count: number;
}) {
  return <DeleteItem label={label} blocked={count?(kind.startsWith('activity_')?'활동 이력 연결을 먼저 해제해 주세요.':'의료진 연결을 먼저 해제해 주세요.'):undefined}
    onDelete={()=>deleteCommon(kind,row.id,row.updated_at)}/>;
}
