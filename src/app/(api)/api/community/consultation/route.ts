import {getAssetContainer} from '@/app/_lib/azure/client.server';
import {memberId} from '@/app/_lib/community/consultation/queries.server';
import {getMedicalFields} from '@/app/_lib/navigation/navigation.server';
import {fieldId} from '@/app/_lib/navigation/medical-fields';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {parseBody} from '@/app/_lib/admin/common/parse-editor';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {deleteManagedImage} from '@/app/_lib/azure/blob.server';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const verifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const maxImageSize = 5 * 1024 * 1024;

// Demo credentials are never valid for a production deployment.
const testSiteKeys = new Set([
  '1x00000000000000000000AA',
  '2x00000000000000000000AB',
  '3x00000000000000000000FF',
]);
const testSecretKeys = new Set([
  '1x0000000000000000000000000000000AA',
  '2x0000000000000000000000000000000AA',
  '3x0000000000000000000000000000000AA',
]);

type SiteverifyResult = {
  success?: boolean;
  hostname?: string;
  'error-codes'?: string[];
};

export async function POST(request: Request) {
  const fail=(message:string,status=400)=>NextResponse.json({saved:false,message},{status});
  const owner_id=await memberId();
  if(!owner_id)return fail('다시 로그인해 주세요.',401);
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  if (!secretKey || !siteKey || (process.env.NODE_ENV === 'production' &&
    (testSecretKeys.has(secretKey) || testSiteKeys.has(siteKey)))) {
    return NextResponse.json(
      { success: false, saved: false, message: '자동입력방지 서비스가 설정되지 않았습니다.' },
      { status: 503 },
    );
  }

  // Reject unreasonably large requests even if a client ignores accept/size rules.
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 6 * 1024 * 1024) {
    return NextResponse.json(
      { success: false, saved: false, message: '첨부파일은 5MB 이하여야 합니다.' },
      { status: 413 },
    );
  }

  let body: FormData;
  try {
    body = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, saved: false, message: '올바르지 않은 요청입니다.' },
      { status: 400 },
    );
  }

  const attachment = body.get('attachment');
  if (attachment instanceof File && attachment.size > maxImageSize) {
    return NextResponse.json(
      { success: false, saved: false, message: '첨부파일은 5MB 이하여야 합니다.' },
      { status: 413 },
    );
  }

  const token = body.get('cf-turnstile-response');
  if (typeof token !== 'string' || !token || token.length > 2048) {
    return NextResponse.json(
      { success: false, saved: false, message: '자동입력방지 확인을 완료해 주세요.' },
      { status: 400 },
    );
  }

  let verified: SiteverifyResult;
  try {
    const response = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: secretKey, response: token }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Turnstile siteverify service unavailable');
    verified = (await response.json()) as SiteverifyResult;
  } catch {
    return NextResponse.json(
      { success: false, saved: false, message: '자동입력방지를 확인하지 못했습니다. 다시 시도해 주세요.' },
      { status: 502 },
    );
  }

  if (!verified.success) {
    return NextResponse.json(
      { success: false, saved: false, message: '자동입력방지 인증에 실패했습니다. 다시 확인해 주세요.' },
      { status: 400 },
    );
  }

  const allowedHosts = process.env.TURNSTILE_ALLOWED_HOSTNAMES
    ?.split(',')
    .map((host) => host.trim())
    .filter(Boolean);
  if (allowedHosts?.length && (!verified.hostname || !allowedHosts.includes(verified.hostname))) {
    return NextResponse.json(
      { success: false, saved: false, message: '허용되지 않은 도메인의 인증 요청입니다.' },
      { status: 403 },
    );
  }

  const get=(k:string)=>String(body.get(k)??'').trim();
  const author=get('name'),title=get('title'),birth=get('birth'),phone=[get('phonePrefix'),get('phoneMiddle'),get('phoneLast')].join('-');
  const question=parseBody(get('body'));
  if(!question||!title||title.length>120||!author||author.length>40||!/^01[016]-[0-9]{3,4}-[0-9]{4}$/.test(phone)||!/^\d{6}$/.test(birth))return fail('제목, 내용, 환자 정보를 확인하세요.');
  if(JSON.stringify(question).includes('"type":"image"'))return fail('사진은 본문 아래 파일 첨부를 사용해 주세요.');
  const db=createMemberClient();
  let specialty_id=null;
  if(get('field')!=='other'){
   const {fields}=await getMedicalFields();
   const selected=fields.find(f=>f.group===get('field')&&(get('category')?f.id===get('category'):f.parent));
   if(!selected)return fail('진료 분야를 다시 선택하세요.');
   const {data,error}=await db.from('specialties').select('id,code').eq('is_active',true).eq('is_published',true);
   specialty_id=data?.find(s=>fieldId(s.code)===selected.id)?.id;
   if(error||!specialty_id)return fail('진료 분야를 확인할 수 없습니다.');
  }
  let path=null;
  if(attachment instanceof File&&attachment.size){
   try{
    if((await getAssetContainer().getProperties()).blobPublicAccess)return fail('비공개 첨부 저장소 설정을 확인해 주세요.',503);
    path=(await uploadManagedImage('consultations',attachment,'still')).path}
   catch{return fail('사진을 저장할 수 없습니다. PNG, JPEG, WebP 파일을 확인하세요.')}
  }
  const {data,error}=await db.from('medical_consultations').insert({owner_id,author,title,phone,birth,question,specialty_id,attachment:path,wants_call:get('wantsCall')==='yes',is_public:get('isPublic')==='yes'}).select('id').single();
  if(error||!data){
   if(path&&error&&/^(22|23|42)/.test(error.code))await deleteManagedImage(path,['consultations']).catch(()=>{});
   return fail('상담을 저장하지 못했습니다. 내 상담에서 접수 여부를 확인해 주세요.',503);
  }
  return NextResponse.json({success:true,saved:true,id:data.id});
}
