'use client';
import PositionBadge,{themes} from './position-badge';

export default function BadgePalette({initial,disabled,onChange}:{
  initial?:string|null;disabled?:boolean;onChange?:(color:string)=>void;
}){
 const selected=initial?.toLowerCase()||themes[0][1];
 const custom=!themes.some(([,hex])=>hex===selected);
 return <fieldset disabled={disabled} className="grid grid-cols-3 gap-3">
  <legend className="mb-2 text-sm font-medium">배지 색상</legend>
  {themes.map(([key,color,name])=><label key={key} className="flex cursor-pointer items-center gap-1">
   <input type="radio" name="color" value={color} defaultChecked={selected===color} onChange={()=>onChange?.(color)} required/>
   <PositionBadge name={name} color={color}/>
  </label>)}
  {custom&&<label className="col-span-full flex cursor-pointer items-center gap-1">
   <input type="radio" name="color" value={selected} defaultChecked onChange={()=>onChange?.(selected)}/>
   <PositionBadge name="기존 색상 유지" color={selected}/>
  </label>}
 </fieldset>
}
