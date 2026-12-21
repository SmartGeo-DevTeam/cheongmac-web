import MemberSection from '@/app/_ui/admin/members/section';
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[]; focus?: string | string[]; q?: string | string[] }> }) {
  return <MemberSection kind="admins" params={await searchParams}/>;
}
