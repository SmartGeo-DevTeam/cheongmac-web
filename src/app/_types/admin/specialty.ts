export type Specialty = {
  id: string; code: string; parent_id: string | null; name: string; href: string;
  image_asset_path: string | null; is_active: boolean; is_published: boolean;
  show_in_navigation: boolean; show_on_home: boolean; navigation_order: number;
  home_order: number | null; created_at: string; updated_at: string;
};
