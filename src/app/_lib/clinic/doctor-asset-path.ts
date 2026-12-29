export type DoctorAssetKind = 'profile' | 'motion';

export function isDoctorAssetPath(path: unknown, kind: DoctorAssetKind): path is string {
  const extension = kind === 'profile' ? 'webp' : 'gif';
  return typeof path === 'string' && new RegExp(`^doctors/${kind}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]${extension}$`).test(path);
}
