import {tabs} from '@/app/_data/about/equipment/tabs';
import type {EquipmentType} from '@/app/_data/about/equipment/equipment';
import type {NonCoveredFee} from '@/app/_types/non-covered-fees/fee';
export const feeGroups=[['room','상급병실료차액'],['procedure','행위료'],['material','치료재료대'],['medication','약제비'],['certificate','제증명수수료'],['other','기타']];
export const equipmentGroups=tabs.slice(1).map(t=>[t.id,t.label]);
export const feeFields={category:'중분류',subcategory:'소분류',code:'코드',name:'명칭',classification:'구분',price:'비용 (천원)',materialIncluded:'치료재료대 포함',medicationIncluded:'약제비 포함',note:'특이사항',updatedAt:'최종변경일'};
export type Kind='equipment'|'non-covered-fees';
export type Entry={id:string;section:string;sort_order:number;created_at:string;updated_at:string;payload:EquipmentType|NonCoveredFee};
