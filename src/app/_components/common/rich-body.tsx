import { createElement, type CSSProperties, type ReactNode } from 'react';
type Node = {type?:string;tag?:string;text?:string;format?:number|string;style?:string;children?:Node[];root?:Node;url?:string;src?:string;altText?:string;listType?:string};
function styles(n:Node):CSSProperties{
 const style:CSSProperties={};
 for(const part of (n.style??'').split(';')){
  const [prop,...rest]=part.split(':'),v=rest.join(':').trim();
  if((prop.trim()==='color'||prop.trim()==='background-color')&&/^(#[a-f\d]{3,8}|rgba?\([0-9., %]+\)|transparent)$/i.test(v))style[prop.trim()==='color'?'color':'backgroundColor']=v;
  if(prop.trim()==='font-size'&&/^\d{1,3}(?:\.\d+)?px$/.test(v))style.fontSize=v;
  if(prop.trim()==='font-family'&&/^["']?[\w가-힣 -]+["']?$/.test(v))style.fontFamily=v;
 }
 if(typeof n.format==='string'&&['left','center','right','justify'].includes(n.format))style.textAlign=n.format as CSSProperties['textAlign'];
 return style;
}
function render(n:Node,key:number|string,depth=0):ReactNode{
 if(!n||depth>24)return null;
 const children=(n.children??[]).map((c,i)=>render(c,i,depth+1));
 const style=styles(n);
 if(typeof n.text==='string'){
  let content:ReactNode=n.text;const format=typeof n.format==='number'?n.format:0;
  if(format&1)content=<strong>{content}</strong>;
  if(format&2)content=<em>{content}</em>;
  if(format&4)content=<s>{content}</s>;
  if(format&8)content=<u>{content}</u>;
  if(format&16)content=<code>{content}</code>;
  if(format&32)content=<sub>{content}</sub>;
  if(format&64)content=<sup>{content}</sup>;
  return <span key={key} style={style}>{content}</span>;
 }
 if(n.type==='linebreak')return <br key={key}/>;
 if(n.type==='horizontalrule')return <hr key={key}/>;
 if(n.type==='image'&&typeof n.src==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-z\d+/]+=*$/i.test(n.src))return <img key={key} src={n.src} alt={n.altText??''} className="max-w-full h-auto"/>;
 if((n.type==='link'||n.type==='autolink')&&typeof n.url==='string'&&/^https?:\/\/[^\s]+$/i.test(n.url))return <a key={key} style={style} href={n.url} rel="noopener noreferrer" className="underline">{children}</a>;
 const tag=n.type==='heading'&&/^h[1-6]$/.test(n.tag??'')?n.tag!:n.type==='list'?(n.listType==='number'?'ol':'ul'):({paragraph:'p',quote:'blockquote',listitem:'li',table:'table',tablerow:'tr',tablecell:'td',code:'pre'} as Record<string,string>)[n.type??'']??'div';
 const cls=tag==='ol'?'list-decimal pl-6':tag==='ul'?'list-disc pl-6':tag==='blockquote'?'border-l-4 pl-4':tag==='td'?'border p-2':tag==='table'?'border-collapse':tag==='pre'?'whitespace-pre-wrap rounded bg-gray-100 p-3':/^h[1-6]$/.test(tag)?'font-bold '+(tag==='h1'?'text-3xl':tag==='h2'?'text-2xl':'text-xl'):'whitespace-pre-wrap';
 return createElement(tag,{key,style,className:cls},children);
}
export default function ReviewBody({body}:{body:object}){
 const root=(body as Node).root;
 return root?<div className="mt-5 space-y-3 break-words">{(root.children??[]).map((n,i)=>render(n,i))}</div>:null;
}
