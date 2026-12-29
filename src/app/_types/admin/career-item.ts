import type { CareerItem } from './doctor-relations';
export type ManagedCareerItem=CareerItem & {created_at:string;updated_at:string;doctorCount:number;doctorIds:string[]};
