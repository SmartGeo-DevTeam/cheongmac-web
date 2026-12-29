import {listOrganizations} from '@/app/_lib/admin/common/organizations/queries.server';
import NewsForm from '@/app/_ui/admin/common/news/form';
import {notFound} from 'next/navigation';
import {getNewsEdit,newsGroups} from '@/app/_lib/admin/common/news/queries.server';
export default async function Page({params}:{params:Promise<{id:string}>}){const id=Number((await params).id);if(!Number.isSafeInteger(id)||id<1)notFound();const row=await getNewsEdit(id);if(!row)notFound();return <NewsForm outlets={await listOrganizations(true)} groups={await newsGroups()} edit={row}/>;}