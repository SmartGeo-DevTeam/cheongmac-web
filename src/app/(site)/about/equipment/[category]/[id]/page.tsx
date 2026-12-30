import { notFound } from 'next/navigation';
import EquipmentCategoryDetail from '@/app/_ui/about/equipment/category-list';
import isEquipmentCategoryId from '@/app/_lib/about/equipment/is-equipment-category-id';
import {equipmentList} from '@/app/_lib/admin/common/catalog/queries.server';

export default async function EquipmentDetailPage({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  const { category, id } = await params;
  const equipment = (await equipmentList()).find(e=>e.id===id);

  if (
    !isEquipmentCategoryId(category) ||
    !equipment ||
    equipment.category !== category
  ) {
    notFound();
  }

  return <EquipmentCategoryDetail category={category} selectedId={id} />;
}
