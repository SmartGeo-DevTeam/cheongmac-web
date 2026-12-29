import 'server-only';
import { cleanupUnreferencedImages } from '@/app/_lib/images/cleanup.server';
import { isRegisteredImage } from '@/app/_lib/resources/publication.server';
export async function cleanupPresentation(path: string) {
  await cleanupUnreferencedImages([path], (p) => isRegisteredImage(p, false), ['doctors/presentations']);
}
