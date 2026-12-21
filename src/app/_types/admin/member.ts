export type MemberKind = 'admins' | 'users';
export type Member = { id: string; email: string | null; role: 'super_admin' | 'admin' | null; created_at: string; last_sign_in_at: string | null; google: boolean };
export type MemberPage = { rows: Member[]; total: number; page: number };
