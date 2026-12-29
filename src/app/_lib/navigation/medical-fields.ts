import type { NavigationItem } from '@/app/_types/site/navigation';

// Keep existing sample records and bookmarked category links working after renames.
const aliases = new Map([
  ['vascular-venous-varicose', 'varicose'],
  ['vascular-venous-pelvic', 'pelvic-vein'],
  ['vascular-venous-varicocele', 'varicocele'],
  ['general-gynecology-uterus', 'fibroids'],
  ['vascular-arterial-occlusion', 'peripheral-artery'],
  ['vascular-dialysis', 'dialysis-access'],
  ['vascular-arterial-foot', 'diabetic-foot'],
  ['vascular-venous-thrombosis', 'dvt'],
]);

export const fieldId = (code:string) => aliases.get(code) ?? 'field-' + code;

export function medicalFields(navigation: NavigationItem[]) {
  const fields = navigation
    .filter((root) => root.id === 'vascular' || root.id === 'general')
    .flatMap((root) => root.children ?? [])
    .flatMap((group) => [group, ...(group.children ?? [])].map((item) => ({
      id: fieldId(item.id),
      label: item.title,
      group: group.id,
      groupName: group.title,
      parent: item === group,
      leaf: !item.children?.length,
    })));
  const options = [...fields.map(({ id, label }) => ({ id, label })), { id: 'other', label: '기타' }];
  return { fields, options, categories: [{ id: 'all', label: '전체' }, ...options] };
}
