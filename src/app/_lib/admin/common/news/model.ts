export type NewsGroup={code:string;name:string;color:string;updated_at:string};
export type NewsKind=string;
export type NewsRecord={outlet_id:string|null;outlet?:{name:string;logo_path:string|null}|null;demo_key:string|null;logo_path:string|null;image_alt:string;home_title:string;home_summary:string;home_order:number;show_home:boolean;id:number;category:NewsKind;title:string;excerpt:string;body:string;published_date:string;image_path:string|null;source:string;article_url:string|null;is_pinned:boolean;is_published:boolean;created_at:string;updated_at:string};
