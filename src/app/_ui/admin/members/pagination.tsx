import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationEllipsis } from '@/app/_components/shadcn/pagination';
import { Button } from '@/app/_components/shadcn/button';
import Link from 'next/link';
export default function MemberPagination({ page, total, href, query }: { page: number; total: number; href: string; query: string }) {
  const last = Math.max(1, Math.ceil(total / 10));
  const pages = [...new Set([1, page - 1, page, page + 1, last].filter(n => n >= 1 && n <= last))].sort((a,b) => a-b);
  const link = (n: number) => `${href}?${new URLSearchParams({ page: String(n), ...(query ? { q: query } : {}) })}`;
  const buttonClass = "h-7 gap-1 rounded-md px-2.5 text-[0.8rem]";
  return <Pagination className="mx-0 w-auto"><PaginationContent className="flex-wrap justify-end gap-1">
    <PaginationItem>{page > 1 ? <Button asChild variant="outline" size="sm" className={buttonClass}><Link href={link(page-1)}>이전</Link></Button> : <Button disabled variant="outline" size="sm" className={buttonClass}>이전</Button>}</PaginationItem>
    {pages.map((n,i) => <PaginationItem key={n} className="flex items-center">{i > 0 && n - pages[i-1] > 1 && <PaginationEllipsis/>}<PaginationLink className="size-7 text-[0.8rem]" href={link(n)} isActive={n === page}>{n}</PaginationLink></PaginationItem>)}
    <PaginationItem>{page < last ? <Button asChild variant="outline" size="sm" className={buttonClass}><Link href={link(page+1)}>다음</Link></Button> : <Button disabled variant="outline" size="sm" className={buttonClass}>다음</Button>}</PaginationItem>
  </PaginationContent></Pagination>;
}
