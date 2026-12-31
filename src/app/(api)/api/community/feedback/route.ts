import {getAssetContainer} from '@/app/_lib/azure/client.server';
import {createMemberClient} from '@/app/_lib/admin/members/privileged.server';
import {uploadManagedImage} from '@/app/_lib/images/upload.server';
import {deleteManagedImage} from '@/app/_lib/azure/blob.server';
import { NextResponse } from 'next/server';
import {
  isFeedbackCaptchaConfigured,
  verifyFeedbackCaptcha,
} from '@/app/_lib/community/feedback/captcha.server';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function stringField(body: FormData, key: string, max: number) {
  const value = body.get(key);
  return typeof value === 'string' ? value.trim().slice(0, max + 1) : '';
}

function error(message: string, status = 400) {
  return NextResponse.json({ success: false, saved: false, message }, { status });
}

export async function POST(request: Request) {
  if (!isFeedbackCaptchaConfigured()) {
    return error('자동입력방지 서비스가 설정되지 않았습니다.', 503);
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 6 * 1024 * 1024) {
    return error('첨부파일은 5MB 이하여야 합니다.', 413);
  }

  let body: FormData;
  try {
    body = await request.formData();
  } catch {
    return error('올바르지 않은 요청입니다.');
  }

  const category = stringField(body, 'category', 30);
  const title = stringField(body, 'title', 120);
  const content = stringField(body, 'content', 2000);
  const name = stringField(body, 'name', 80);
  const phonePrefix = stringField(body, 'phonePrefix', 3);
  const phoneMiddle = stringField(body, 'phoneMiddle', 4);
  const phoneLast = stringField(body, 'phoneLast', 4);
  const captchaAnswer = stringField(body, 'captchaAnswer', 5);
  const captchaToken = stringField(body, 'captchaToken', 200);

  if (!['praise', 'suggestion', 'complaint'].includes(category)) {
    return error('분류를 선택해 주세요.');
  }
  if (!title || title.length > 120 || !content || content.length > 2000 || !name || name.length > 80) {
    return error('필수 입력 항목을 확인해 주세요.');
  }
  if (!['010', '011', '016'].includes(phonePrefix) || !/^\d{3,4}$/.test(phoneMiddle) || !/^\d{4}$/.test(phoneLast)) {
    return error('연락처를 확인해 주세요.');
  }

  const attachment = body.get('attachment');
  if (attachment instanceof File && attachment.size > 0) {
    if (attachment.size > MAX_FILE_SIZE || !ALLOWED_IMAGES.has(attachment.type)) {
      return error('5MB 이하의 PNG, JPG, WEBP 또는 GIF 파일만 첨부할 수 있습니다.');
    }
  }

  if (!verifyFeedbackCaptcha(captchaAnswer, captchaToken)) {
    return error('자동입력방지 숫자가 틀렸거나 만료되었습니다. 다시 입력해 주세요.');
  }

  const db=createMemberClient();
  const doctor_id=stringField(body,'doctor_id',36)||null;
  if(doctor_id){
    const {data}=await db.from('doctors').select('id').eq('status','active').eq('id',doctor_id).maybeSingle();
    if(!data)return error('의료진을 다시 선택하세요.');
  }
  let path:string|null=null;
  if(attachment instanceof File&&attachment.size){
    try{
      if((await getAssetContainer().getProperties()).blobPublicAccess)return error('첨부 저장소 설정을 확인하세요.',503);
      path=(await uploadManagedImage('feedback',attachment,attachment.type==='image/gif'?'gif':'still')).path;
    }catch{return error('이미지를 저장하지 못했습니다. 파일을 확인하세요.')}
  }
  const {error:failure}=await db.from('community_feedback').insert({
    category,title,content,name,phone:[phonePrefix,phoneMiddle,phoneLast].join('-'),
    doctor_id,attachment:path,consent:category==='praise'&&body.get('consent')==='on'
  });
  if(failure){
    if(path&&/^2[23]/.test(failure.code))await deleteManagedImage(path,['feedback']).catch(()=>{});
    return error('접수 결과를 확인하지 못했습니다.',503);
  }
  return NextResponse.json({success:true,saved:true});
}
