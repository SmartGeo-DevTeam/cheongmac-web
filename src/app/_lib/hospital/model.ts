import type {FacilityType} from '@/app/_data/about/tour/facilities/facilities';
import type {FloorType} from '@/app/_data/about/tour/floors/floors';

export const fields={
 name:'병원 이름',english:'영문 병원 이름',director:'대표자',registration:'사업자등록번호',
 phone:'대표전화',fax:'팩스',address:'도로명 주소 (복사)',extra:'상세 주소',
 weekday:'평일',lunch:'점심시간',saturday:'토요일',closed:'휴진 안내',
 opened:'개원',departments:'진료과',specialty:'전문진료 영역',scale:'규모',
 lat:'위도',lng:'경도',navermap:'네이버지도',kakaomap:'카카오맵',tmap:'티맵',googlemap:'구글맵',
 youtube:'유튜브',instagram:'인스타그램','naver-blog':'네이버 블로그','naver-talktalk':'네이버 톡톡',
} as const;
export type Key=keyof typeof fields;
export type Info=Record<Key,string>;
export type Floor=Omit<FloorType,'id'>&{label:string};
export type Facility=Omit<FacilityType,'floor'|'id'>;
export type Board='facility-types'|'floors'|'facilities'|'hospital-info';
export type Entry<T>={id:string;parent_id:string|null;payload:T;updated_at:string;created_at:string};
export type Tour={types:Entry<{name:string;color:string}>[];floors:Entry<Floor>[];facilities:Entry<Facility>[]};
export const fullAddress=(h:Info)=>[h.address,h.extra].filter(Boolean).join(' ');
