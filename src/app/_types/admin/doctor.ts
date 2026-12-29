export type DoctorStatus='draft'|'active'|'retired';
export type Doctor={youtube_ids?:string[];id:string;name:string;english_name:string|null;slug:string;position_id:string|null;introduction:string|null;description:string|null;status:DoctorStatus;sort_order:number|null;created_at:string;updated_at:string;doctor_qualifications?:{qualification_id:string;sort_order:number}[];doctor_assets?:DoctorAsset[]};

export type DoctorAsset={asset_type:"profile"|"motion";asset_path:string;file_size:number};
