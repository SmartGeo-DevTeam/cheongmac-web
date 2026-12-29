export type SmallBanner={id:string;title:string;background_color:string;image_path:string|null;link_label:string;link_url:string;is_active:boolean;sort_order:number;updated_at:string;created_at:string};

export const legacyBannerPath=(path:string|null)=>!!path&&/^assets\/images\/home-notice-[123]\.png$/.test(path);
