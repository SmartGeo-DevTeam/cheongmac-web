import {listCommunityNews,newsGroups} from '@/app/_lib/admin/common/news/queries.server';
import NewsManager from '@/app/_ui/admin/common/news/manager';
export default async function Page(){return <NewsManager groups={await newsGroups()} rows={await listCommunityNews()}/>;}
