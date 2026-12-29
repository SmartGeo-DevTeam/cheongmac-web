export type Organization = {
 id:string; name:string; kind:string;
 logo_path:string|null; photo_path:string|null; description:string;
 phone:string; tags:string[]; website:string|null; created_at:string; updated_at:string;
};
export type PartnerKind={code:string;name:string;color:string;created_at:string;updated_at:string};
export function asset(path:string|null,admin=false){
 return path ? path.startsWith('/') ? path : (admin?'/api/admin/resources/':'/api/resources/')+path : undefined;
}
