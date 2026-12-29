import { listPopups,popupEnabled } from '@/app/_lib/admin/home/popups/queries.server';
import PopupSection from '@/app/_ui/admin/home/popups/section';
export default async function Page(){return <PopupSection enabled={await popupEnabled()} rows={await listPopups()}/>;}
