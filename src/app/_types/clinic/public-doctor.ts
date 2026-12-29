export type PublicDoctor = {
  id: string;
  youtubeIds: string[];
  slug: string;
  name: string;
  englishName: string | null;
  position: string;
  introduction: string | null;
  description: string | null;
  qualifications: string[];
  specialties: { id: string; name: string; href: string | null }[];
  careers: { id: string; content: string; period: string | null; isFeatured: boolean }[];
  profilePath: string | null;
  motionPath: string | null;
};
