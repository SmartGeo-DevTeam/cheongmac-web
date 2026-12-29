export type DoctorLookupKind = 'position' | 'qualification' | 'activity_type' | 'activity_place';
export type DoctorLookup = {
  id: string;
  name: string;
  color?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};
