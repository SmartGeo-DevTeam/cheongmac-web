export const sections={collaboration:'학술교류', conferences:'학회활동'};
export type Section=keyof typeof sections;
export type AcademicPost={
 id:string;section:Section;title:string;description:string;event_date:string|null;
 organization:string;speaker:string;award:string;image_path:string|null;alt:string;
 is_hero:boolean;hero_order:number|null;speaker_id:string|null;created_at:string;updated_at:string;
};
export function imageUrl(path:string|null,admin=false){
 if(!path)return '';
 return path.startsWith('/')?path:(admin?'/api/admin/resources/':'/api/resources/')+path;
}
