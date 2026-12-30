import IntroductionSocialActivities from '@/app/_ui/about/introduction/social/activities';
import IntroductionSocialMessage from '@/app/_ui/about/introduction/social/message';
import IntroductionSocialRecentActivities from '@/app/_ui/about/introduction/social/recent-activities';

import {socialData} from '@/app/_lib/admin/common/introduction/queries.server';
export default async function AboutIntroductionSocialPage() {
  const {recents,message,activities}=await socialData();
  return (
    <>
      {recents.length>0&&<IntroductionSocialRecentActivities recents={recents} />}
      {message&&<IntroductionSocialMessage message={message} />}
      {activities.length>0&&<IntroductionSocialActivities activities={activities} />}
    </>
  );
}
