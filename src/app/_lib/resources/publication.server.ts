import 'server-only';
import { isDoctorAssetPath } from '@/app/_lib/clinic/doctor-asset-path';
import { createMemberClient } from '@/app/_lib/admin/members/privileged.server';

/** Explicit feature registry: add exact reference checks for future content types. */
export async function isRegisteredImage(path: string, publishedOnly: boolean): Promise<boolean> {
  if (/^tour\/[a-f0-9-]{36}\.webp$/.test(path)){
    const {data,error}=await createMemberClient().from("hospital_directory").select("id").eq("board","facilities").contains("assets",[path]).limit(1);
    if(error)throw Error("Facility lookup failed");
    return data.length>0;
  }
  if (/^introduction\/[0-9a-f-]{36}\.webp$/.test(path)){
    const {data,error}=await createMemberClient().from('introduction_entries').select('id').or('image_path.eq.'+path+',desktop_path.eq.'+path).limit(1);
    if(error)throw Error('Introduction lookup failed');
    return data.length>0;
  }
  if (/^equipment\/[a-f0-9-]{36}\.webp$/.test(path)){
    const {data,error}=await createMemberClient().from('hospital_catalog').select('id').eq('kind','equipment').contains('assets',[path]).limit(1);
    if(error)throw Error('Equipment lookup failed');
    return data.length>0;
  }
  if (/^academics\/[0-9a-f-]{36}\.webp$/.test(path)) {
    const {data,error}=await createMemberClient().from('academic_posts').select('id').eq('image_path',path).limit(1);
    if(error)throw Error('Academic image lookup failed');
    return !!data.length;
  }
  if (/^patient-reviews\/[0-9a-f-]{36}\.(webp|gif)$/.test(path)) {
    if(publishedOnly)return false;
    const q=createMemberClient().from('patient_reviews').select('id').or(`image_path.eq.${path},before_path.eq.${path},after_path.eq.${path},diagnostic_before_path.eq.${path},diagnostic_after_path.eq.${path},motion_path.eq.${path}`);
    const {data,error}=await q.limit(1);if(error)throw new Error('Review image lookup failed');return !!data.length;
  }
  if (/^community\/(organizations|news)\/[0-9a-f-]{36}\.webp$/.test(path)) {
    const {data,error}=await createMemberClient().from('common_organizations').select('id,kind').or('logo_path.eq.'+path+',photo_path.eq.'+path);
    if(error)throw Error('Organization image lookup failed');
    if(data.length){
      if(!publishedOnly||data.some(r=>r.kind!=='press'))return true;
      const linked=await createMemberClient().from('community_news_content').select('id').eq('is_published',true).in('outlet_id',data.map(r=>r.id)).limit(1);
      if(linked.error)throw Error('News reference lookup failed');
      if(linked.data.length)return true;
    }
  }
  if (/^community\/news\/[0-9a-f-]{36}\.webp$/.test(path)) {
    let q=createMemberClient().from('community_news_content').select('id').or(`image_path.eq.${path},logo_path.eq.${path}`);
    if(publishedOnly)q=q.eq('is_published',true);
    const {data,error}=await q.limit(1);if(error)throw Error('Community image lookup failed');return !!data.length;
  }
  if (/^home\/small-banners\/[0-9a-f-]{36}\.webp$/.test(path)) {
    let q=createMemberClient().from('home_small_banners').select('id').eq('image_path',path);
    if(publishedOnly)q=q.eq('is_active',true);
    const {data,error}=await q.limit(1);if(error)throw Error('Banner image lookup failed');return !!data.length;
  }
  if (/^doctors\/presentations\/[0-9a-f-]{36}\.webp$/.test(path)) {
    const client = createMemberClient();
    const result = publishedOnly
      ? await client
          .from('doctor_presentations')
          .select('id,doctor_presentation_links!inner(doctors!inner(status))')
          .eq('image_path', path)
          .eq('doctor_presentation_links.doctors.status', 'active')
          .limit(1)
      : await client.from('doctor_presentations').select('id').eq('image_path', path).limit(1);
    if (result.error) throw new Error('Presentation reference lookup failed');
    return result.data.length > 0;
  }
  if (isDoctorAssetPath(path, 'profile') || isDoctorAssetPath(path, 'motion')) {
    const client = createMemberClient();
    const query = publishedOnly
      ? client.from('doctor_assets').select('id,doctors!inner(status)').eq('doctors.status', 'active')
      : client.from('doctor_assets').select('id');
    const { data, error } = await query.eq('asset_path', path).limit(1);
    if (error) throw new Error('Resource reference lookup failed');
    return Boolean(data?.length);
  }
  if (/^specialties\/home\/[0-9a-f-]{36}\.webp$/.test(path)) {
    let query = createMemberClient().from('specialties').select('id').eq('image_asset_path', path);
    if (publishedOnly) query = query.eq('show_on_home', true);
    const { data, error } = await query.limit(1);
    if (error) throw new Error('Resource reference lookup failed');
    return Boolean(data?.length);
  }
  const match = /^home\/slides\/(desktop|mobile)\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/i.exec(path);
  if (!match) return false;
  const column = match[1] === 'desktop' ? 'desktop_asset_path' : 'mobile_asset_path';
  let query = createMemberClient().from('home_hero_slides').select('id').eq(column, path);
  if (publishedOnly) query = query.eq('is_active', true);
  const { data, error } = await query.limit(1);
  if (error) throw new Error('Resource reference lookup failed');
  return Boolean(data?.length);
}

/** Member-only images must be referenced by a published review. */
export async function isPublishedReviewImage(path:string){
 if(!/^patient-reviews\/[0-9a-f-]{36}\.(webp|gif)$/.test(path))return false;
 const {data,error}=await createMemberClient().from('patient_reviews').select('id').eq('is_published',true).or(`image_path.eq.${path},before_path.eq.${path},after_path.eq.${path},diagnostic_before_path.eq.${path},diagnostic_after_path.eq.${path},motion_path.eq.${path}`).limit(1);
 if(error)throw Error('Review image lookup failed');return !!data.length;
}
