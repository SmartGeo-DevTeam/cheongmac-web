import {conferenceItems} from '@/app/_lib/admin/common/academics/queries.server';
import PageHeader from '@/app/_components/common/page-header';
import ConferencesHero from '@/app/_ui/academics/conferences/conference-hero';
import ConferencesList from '@/app/_ui/academics/conferences/conference-list';
import ConferencesMessage from '@/app/_ui/academics/conferences/message';

export default async function AcademicsConferencesPage() {
  const {years,hero}=await conferenceItems();
  return (
    <>
      <PageHeader
        title="학회활동"
        desc={`국내외 주요 학회에서 꾸준히 활동하며 \n혈관의학 발전에 기여하고 있습니다.`}
      />

      <ConferencesMessage />
      {hero.length>0&&<ConferencesHero items={hero}/>}
      {years.length>0&&<ConferencesList key={years.map(y=>y.year).join()} conferenceYears={years}/>}
    </>
  );
}
