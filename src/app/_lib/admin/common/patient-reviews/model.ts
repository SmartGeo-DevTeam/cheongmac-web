export const kinds = {
  reviews: '치료 후기',
  'before-after': '치료 전후',
  interviews: '영상 인터뷰',
} as const;
export type Kind = keyof typeof kinds;
export const categories = [
  '하지정맥류',
  '골반정맥류',
  '정계정맥류',
  '자궁근종',
  '하지동맥폐색증',
  '투석혈관',
  '당뇨발',
  '심부정맥혈전증',
  '기타',
];
export const images = {
  image_path: '대표 이미지',
  before_path: '치료 전 이미지',
  after_path: '치료 후 이미지',
  diagnostic_before_path: '치료 전 검사 이미지',
  diagnostic_after_path: '치료 후 검사 이미지',
};
export type ImageKey = keyof typeof images;
export const imageKeys = Object.keys(images) as ImageKey[];
export type ReviewRow = {
  id: string;
  kind: Kind;
  title: string;
  category: string;
  review_date: string;
  display_name: string;
  created_at: string;
  updated_at: string;
  image_path: string | null;
  before_path: string | null;
  after_path: string | null;
  patient_review_doctors: { doctor_id: string }[];
};
export type Review = ReviewRow & {
  quote: string | null;
  after_treatment: string | null;
  diagnostic_before_path: string | null;
  diagnostic_after_path: string | null;
  age: number | null;
  gender: string | null;
  patient_review_terms: { term_id: string; position: number }[];
  diagnosis: string | null;
  treatment: string | null;
  prior_treatment: string | null;
  summary: string | null;
  keywords: string[];
  body: object;
  image_alt: string | null;
  youtube_id: string | null;
};
export const base = '/admin/common/patient-reviews';
export function videoId(value: string) {
  try {
    const u = new URL(value);
    if (!['https:', 'http:'].includes(u.protocol)) return null;
    const [, path, id] = u.pathname.split('/');
    const key =
      u.hostname === 'youtu.be'
        ? path
        : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(u.hostname)
          ? path === 'watch'
            ? u.searchParams.get('v')
            : ['embed', 'shorts', 'live'].includes(path)
              ? id
              : null
          : null;
    return key && /^[a-zA-Z0-9_-]{11}$/.test(key) ? key : null;
  } catch {
    return null;
  }
}

export const termLabels = { diagnosis: '진단명', treatment: '치료 방법' } as const;
export type TermKind = keyof typeof termLabels;
export type Term = { id: string; kind: TermKind; name: string; created_at: string; updated_at: string };
