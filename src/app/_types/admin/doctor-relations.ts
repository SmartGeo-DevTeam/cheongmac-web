export type Career = { id: string | null; content: string; period: string | null; is_featured: boolean };
export type Relations = {
  presentations: string[];
  specialties: string[];
  qualifications: string[];
  careers: Career[];
};
export type SpecialtyOption = { id: string; name: string; href: string };

export type CareerItem = { id: string; content: string };
