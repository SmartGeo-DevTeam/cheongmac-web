export const groups={history:['event','era','year'],social:['activity','group']} as const;
export type PageKey=keyof typeof groups;
export type Kind=typeof groups[PageKey][number];
export const names:Record<Kind,string>={era:'시기',event:'연혁 목록',year:'연도',activity:'사회공헌 목록',group:'구분'};
export type Entry={
 id:string;kind:Kind;title:string;description:string|null;sort_order:number;
 parent_id:string|null;color:string;reference_date:string|null;anchor:string|null;event_date:string|null;period:string|null;
 image_path:string|null;desktop_path:string|null;created_at:string;updated_at:string;
};
export function photoUrl(path:string|null,admin=false){
 return !path?'':path.startsWith('/')?path:(admin?'/api/admin/resources/':'/api/resources/')+path;
}
