import 'server-only';
import sharp from 'sharp';

export const IMAGE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const formats = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' } as const;

export const IMAGE_PROFILES = {
  default: { width: 1920, height: 1920, quality: 65 },
  heroDesktop: { width: 1920, height: 1080, quality: 68 },
  heroMobile: { width: 1080, height: 1920, quality: 68 },
  specialtySquare: { width: 960, height: 960, quality: 65 },
  thumbnail: { width: 640, height: 640, quality: 62 },
} as const;
export type ImageProfile = keyof typeof IMAGE_PROFILES;

/** Decode, validate and optimize all supported still images before storage. */
export async function optimizeImage(file: File, profile: ImageProfile = 'default') {
  if (!Object.prototype.hasOwnProperty.call(formats, file.type) || file.size < 1 || file.size > IMAGE_UPLOAD_MAX_BYTES) {
    throw new Error('Unsupported image type or size');
  }
  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: 'warning' });
  const metadata = await image.metadata();
  if (metadata.format !== formats[file.type as keyof typeof formats] || !metadata.width || !metadata.height || (metadata.pages ?? 1) !== 1) {
    throw new Error('Invalid or animated image');
  }
  const { width, height, quality } = IMAGE_PROFILES[profile];
  const side = Math.min(width, height, metadata.width, metadata.height);
  const result = await image.rotate().resize(profile === 'specialtySquare' ? { width: side, height: side, fit: 'cover', position: 'centre', withoutEnlargement: true } : { width, height, fit: 'inside', withoutEnlargement: true })
    .webp({ quality, alphaQuality: 85, effort: 6, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  if (result.info.format !== 'webp' || result.data.length < 1 || result.data.length > IMAGE_UPLOAD_MAX_BYTES) {
    throw new Error('Invalid optimized image');
  }
  return { bytes: result.data, contentType: 'image/webp' as const, extension: 'webp' as const,
    width: result.info.width, height: result.info.height, originalBytes: file.size };
}
