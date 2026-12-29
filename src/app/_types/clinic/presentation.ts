export type Presentation = {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  category: string | null;
  subject: string | null;
  location: string | null;

  image_path: string | null;
};
export type ManagedPresentation = Presentation & {
  created_at: string;
  updated_at: string;
  doctorIds: string[];
  activity_type_id: string | null;
  activity_place_id: string | null;
};
export type RelatedDoctor = {
  id: string;
  name: string;
  retired: boolean;
  positionId: string | null;
  qualificationIds: string[];
};
