"use client";

import { isDoctorAssetPath } from '@/app/_lib/clinic/doctor-asset-path';
import { useState, type ImgHTMLAttributes } from 'react';

const DEFAULT_PROFILE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360"><circle cx="150" cy="112" r="58" fill="#cbd5e1"/><path d="M35 360v-55a115 115 0 0 1 230 0v55z" fill="#cbd5e1"/></svg>');

type DoctorProfileImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'alt' | 'onError'> & {
  name: string;
  profilePath?: string | null;
  motionPath?: string | null;
  preferMotion?: boolean;
};

function resourceUrl(path: string | null | undefined, kind: 'profile' | 'motion') {
  return isDoctorAssetPath(path, kind) ? `/api/resources/${path}` : null;
}

function ProfileImage({ candidates, name, ...props }: Omit<DoctorProfileImageProps, 'profilePath' | 'motionPath' | 'preferMotion'> & { candidates: string[] }) {
  const [index, setIndex] = useState(0);
  return <img {...props} key={candidates[index]} src={candidates[index]} alt={`${name} 의료진`} onError={() => setIndex(current => Math.min(current + 1, candidates.length - 1))} />;
}

/** Public doctor images: motion → profile → local neutral placeholder. Layout belongs to callers. */
export default function DoctorProfileImage({ name, profilePath, motionPath, preferMotion = false, ...props }: DoctorProfileImageProps) {
  const candidates = [preferMotion ? resourceUrl(motionPath, 'motion') : null, resourceUrl(profilePath, 'profile'), DEFAULT_PROFILE].filter((url): url is string => Boolean(url));
  return <ProfileImage key={candidates.join('|')} candidates={candidates} name={name} {...props} />;
}
