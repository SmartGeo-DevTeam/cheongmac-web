"use client";

import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { cn } from '@/app/_lib/shadcn/utils';

/** 관리자 인증 리소스의 목록용 미리보기. */
export default function AdminImageThumbnail({path,label,className,linkOnly=false,previewQuery=""}:{path:string|null|undefined;label:string;className?:string;linkOnly?:boolean;previewQuery?:string}) {
  const [failedPath,setFailedPath]=useState<string|null>(null);
  const url=path?.startsWith('/introduction/history/')?path:path?`/api/admin/resources/${path.split('/').map(encodeURIComponent).join('/')}`:'';
  const frame=cn('flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-cm-muted',className);
  return <div className="flex shrink-0 flex-col items-center gap-1">
    {url&&failedPath!==url?<a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label} 이미지 새 탭에서 열기`} title={`${label} 이미지 크게 보기`} className={cn(frame,'cursor-zoom-in focus-visible:outline-2 focus-visible:outline-cm-ring')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {linkOnly?<ImageIcon className="size-4"/>:<img src={url+previewQuery} alt={`${label} 이미지`} loading="lazy" decoding="async" className="size-full object-cover" onError={()=>setFailedPath(url)}/>}
    </a>:<div className={frame} title={path?'이미지를 불러올 수 없습니다.':'등록된 이미지 없음'}><ImageIcon className="size-4 text-cm-muted-foreground" aria-hidden="true"/><span className="sr-only">{path?'이미지 로딩 실패':'이미지 없음'}</span></div>}
    <span className="text-xs text-cm-muted-foreground">{label}</span>
  </div>;
}
