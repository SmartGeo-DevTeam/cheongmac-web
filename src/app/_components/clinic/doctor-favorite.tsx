'use client';
import {Heart} from 'lucide-react';
import {useEffect,useState} from 'react';

export default function DoctorFavorite({id,name,className='',size}:{id:string;name:string;className?:string;size:string}){
 const key='cheongmac:favorite:'+id;
 const [liked,setLiked]=useState(false);
 useEffect(()=>{
  function sync(){
   try{setLiked(localStorage.getItem(key)==='1');}catch{/* 브라우저 저장소 차단 시 현재 화면에서만 유지 */}
  }
  sync();
  window.addEventListener('storage',sync);
  window.addEventListener('pageshow',sync);
  return ()=>{window.removeEventListener('storage',sync);window.removeEventListener('pageshow',sync);};
 },[key]);
 return <button type="button" className={'cursor-pointer '+className} aria-label={name+' 관심 의료진'} aria-pressed={liked}
  onClick={()=>{
   setLiked(!liked);
   try{if(liked)localStorage.removeItem(key);else localStorage.setItem(key,'1');}catch{}
  }}>
  <Heart aria-hidden className={size+(liked?' text-red-500 fill-current':' text-[#B2AFAC]')}/>
 </button>;
}
