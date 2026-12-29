import NewsBoard from '@/app/_ui/community/news/news-board';
import {getPublishedNews} from '@/app/_lib/admin/common/news/queries.server';
export default async function CommunityNewsPage(){return <NewsBoard items={await getPublishedNews()}/>;}
