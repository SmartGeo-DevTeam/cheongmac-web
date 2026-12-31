export type MemberKind = 'admins' | 'users';
export type Member = { id: string; display_name: string | null; updated_at: string; requested_at: string | null; email: string | null; role: 'super_admin' | 'admin' | null; created_at: string; last_sign_in_at: string | null; google: boolean };
export type MemberPage = { rows: Member[]; total: number; page: number };
