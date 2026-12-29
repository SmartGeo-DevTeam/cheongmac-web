import 'server-only';
import { signedIn } from '@/app/_lib/auth/member.server';

// Only the existing demonstration case descriptions are gated by membership.
export async function canViewProtectedCaseDetail(): Promise<boolean> {
  return signedIn();
}
