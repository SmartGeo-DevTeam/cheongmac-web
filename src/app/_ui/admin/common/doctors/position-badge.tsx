import { Badge } from '@/app/_components/shadcn/badge';
import { badgeText } from './badge-text';
export const themes = [
  ['blue', '#2563eb', '파랑'],
  ['green', '#166534', '초록'],
  ['sky', '#075985', '하늘'],
  ['purple', '#6b21a8', '보라'],
  ['red', '#991b1b', '빨강'],
  ['gray', '#374151', '회색'],
  ['orange', '#9a3412', '주황'],
  ['amber', '#92400e', '노랑'],
  ['lime', '#3f6212', '연두'],
  ['teal', '#115e59', '청록'],
  ['indigo', '#3730a3', '남색'],
  ['pink', '#9d174d', '분홍'],
] as const;
export default function PositionBadge({ color = '#2563eb', name }: { color?: string; name: string }) {
  const theme = themes.find((x) => x[1] === color.toLowerCase());
  return theme ? (
    <Badge variant={theme[0]}>{name}</Badge>
  ) : (
    <Badge style={{ backgroundColor: color, color: badgeText(color) }}>{name}</Badge>
  );
}
