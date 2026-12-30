import { HistorySection } from '@/app/_ui/about/introduction/history/history-section';
import {historyData} from '@/app/_lib/admin/common/introduction/queries.server';

export default async function AboutIntroductionHistoryPage() {
  const histories=await historyData();
  return (
    <>
      {histories.map((section, index) => (
        <HistorySection
          key={section.id}
          section={section}
          isFirst={index === 0}
        />
      ))}
    </>
  );
}
