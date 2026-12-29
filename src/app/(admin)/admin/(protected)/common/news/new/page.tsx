import {listOrganizations} from '@/app/_lib/admin/common/organizations/queries.server';
import NewsForm from '@/app/_ui/admin/common/news/form';
import {newsGroups} from '@/app/_lib/admin/common/news/queries.server';
import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
export default async function Page({searchParams}:{searchParams:Promise<{category?:string}>}){await requireAdmin();const k=(await searchParams).category;const groups=await newsGroups();return <NewsForm outlets={await listOrganizations(true)} groups={groups} category={groups.find(g=>g.code===k)?.code??'notice'}/>;}