import Link from 'next/link';
import { Input } from '@/app/_components/shadcn/input';
import { Button } from '@/app/_components/shadcn/button';

export default function MemberSearch({ query, href }: { query: string; href: string }) {
  return (
    <form action={href} method="get" className="flex min-w-0 flex-wrap items-center gap-2">
      <Input key={query} name="q" defaultValue={query} maxLength={254} placeholder="이메일, 이름 검색..." aria-label="이메일, 이름 검색" className="h-8 w-full min-w-0 max-w-sm rounded-lg px-2.5 py-1 text-cm-foreground sm:w-64 lg:w-96" />
      <Button type="submit" variant="outline" size="sm" className="rounded-lg">검색</Button>
      {query && <Button asChild variant="ghost" size="sm"><Link href={href}>초기화</Link></Button>}
    </form>
  );
}
