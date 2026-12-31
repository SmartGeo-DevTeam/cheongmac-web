import {publicFacilities} from '@/app/_lib/hospital/queries.server';
import FacilityDirectory from '@/app/_ui/about/tour/facilities/facility-directory';

export default async function AboutTourFacilitiesPage() {
  return <FacilityDirectory facilities={await publicFacilities()} />;
}
