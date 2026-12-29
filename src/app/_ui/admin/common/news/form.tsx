'use client';
import {Toaster} from '@/app/_components/shadcn/sonner';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {toast} from 'sonner';
import {Button} from '@/app/_components/shadcn/button';
import {Input} from '@/app/_components/shadcn/input';
import {Label} from '@/app/_components/shadcn/label';
import {Textarea} from '@/app/_components/shadcn/textarea';
import {Switch} from '@/app/_components/shadcn/switch';
import {Tabs,TabsList,TabsTrigger} from '@/app/_components/shadcn/tabs';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/app/_components/shadcn/select';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/app/_components/shadcn/dialog';
import AdminImageThumbnail from '@/app/_components/admin/image-thumbnail';
import {type NewsGroup,type NewsKind,type NewsRecord} from '@/app/_lib/admin/common/news/model';
import {saveCommunityNews} from '@/app/_lib/admin/common/news/actions';


import Editor from '@/app/_components/admin/content-editor';
function initialBody(text?:string){
 if(!text)return undefined;
 try{if(JSON.parse(text)?.root?.type==='root')return text;}catch{}
 const base={version:1,direction:null,format:'',indent:0};
 return JSON.stringify({root:{...base,type:'root',children:text.split('\n').map(text=>({...base,type:'paragraph',children:text?[{version:1,type:'text',text,detail:0,format:0,mode:'normal',style:''}]:[]}))}});
}
export default function NewsForm({edit,category,groups,outlets}:{outlets:{id:string;name:string}[];groups:NewsGroup[];edit?:NewsRecord;category?:NewsKind}){
 const router=useRouter(),[kind,setKind]=useState<NewsKind>(edit?.category??category??'notice'),[ready,setReady]=useState(false),[published,setPublished]=useState(edit?.is_published??false),[pinned,setPinned]=useState(edit?.is_pinned??false),[outlet,setOutlet]=useState(edit?.outlet_id??'none'),[busy,setBusy]=useState(false);
 async function save(form:FormData){setBusy(true);try{const ret=await saveCommunityNews(form);if(ret.ok){toast.success(ret.message);router.push('/admin/common/news');router.refresh();}else toast.error(ret.message);}catch{toast.error('저장하지 못했습니다.');}finally{setBusy(false);}}
 return <section className="space-y-5"><Toaster/><h1 className="text-2xl font-semibold">청맥 소식 {edit?'수정':'등록'}</h1>
 <form key={edit?.id??'new'} className="grid gap-5 lg:grid-cols-2" onSubmit={e=>{e.preventDefault();void save(new FormData(e.currentTarget));}}> <input type="hidden" name="id" value={edit?.id??''}/><input type="hidden" name="updated_at" value={edit?.updated_at??''}/><input type="hidden" name="category" value={kind}/>
 <section className="grid min-w-0 content-start gap-5 rounded-xl border bg-cm-card p-5"><h2 className="text-lg font-semibold">기본 정보</h2>
 <div className="grid grid-cols-2 gap-3"><div className="grid gap-2"><Label>구분</Label><Select value={kind} onValueChange={v=>setKind(v as NewsKind)}><SelectTrigger aria-label="구분"><SelectValue/></SelectTrigger><SelectContent>{groups.map(({code:k,name:v})=><SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select></div><div className="grid gap-2"><Label htmlFor="published_date">게시일</Label><Input required type="date" id="published_date" name="published_date" defaultValue={edit?.published_date??new Date(Date.now()+9*3600000).toISOString().slice(0,10)}/></div></div> <div className="grid gap-2"><Label htmlFor="title">제목</Label><Input required id="title" name="title" maxLength={200} defaultValue={edit?.title}/></div> <div className="grid gap-2"><Label htmlFor="excerpt">목록 요약</Label><Textarea id="excerpt" name="excerpt" maxLength={1000} defaultValue={edit?.excerpt}/></div> <div className="grid gap-2"><Label htmlFor="outlet">언론사 (선택)</Label>
 <Select value={outlet} onValueChange={setOutlet}><SelectTrigger id="outlet" className="w-full"><SelectValue/></SelectTrigger>
 <SelectContent><SelectItem value="none">선택 안 함</SelectItem>{outlets.map(o=><SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent></Select>
 <input type="hidden" name="outlet_id" value={outlet==='none'?'':outlet}/>
 </div>
 <div className="grid gap-2"><Label htmlFor="article_url">원문 링크 (선택)</Label><Input id="article_url" name="article_url" type="url" maxLength={2000} defaultValue={edit?.article_url??''}/></div>
 </section>
 <section className="grid min-w-0 content-start gap-5 rounded-xl border bg-cm-card p-5"><h2 className="text-lg font-semibold">이미지 및 게시 설정</h2>
 <div className="grid gap-2"><Label htmlFor="image">대표 / 본문 이미지</Label>{(edit?.image_path||edit?.demo_key)&&<>{edit.image_path?<AdminImageThumbnail path={edit.image_path} label="기존 이미지" className="size-24"/>:<span className="text-xs">기존 예시 이미지 사용 (있는 경우)</span>}<label className="text-sm flex gap-2"><input name="remove_image" type="checkbox"/>기존 이미지 삭제</label></>}<Input id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp"/></div>
 <Label htmlFor="alt">이미지 설명</Label><Input id="alt" name="image_alt" maxLength={200} defaultValue={edit?.image_alt}/>
 <div className="flex flex-wrap gap-5"><Label className="flex items-center gap-2"><Switch checked={pinned} onCheckedChange={setPinned}/>상단 고정</Label><Label className="flex items-center gap-2"><Switch checked={published} onCheckedChange={setPublished}/>게시</Label></div></section><section className="min-w-0 rounded-xl border bg-cm-card p-5 lg:col-span-2"><h2 className="mb-4 text-lg font-semibold">본문</h2><Editor initial={initialBody(edit?.body)} onReady={setReady}/></section>
 <div className="flex justify-end gap-2 lg:col-span-2"><Button type="button" variant="outline" onClick={()=>router.push('/admin/common/news')}>목록</Button>
 <input type="hidden" name="is_pinned" value={pinned?'on':'off'}/><input type="hidden" name="is_published" value={published?'on':'off'}/><Button type="submit" disabled={busy||!ready}>{busy?'저장 중':'저장'}</Button></div></form></section>;}