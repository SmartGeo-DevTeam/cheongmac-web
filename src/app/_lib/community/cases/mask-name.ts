/** Public DTOs must never contain the unmasked patient name. */
export function maskPatientName(name: string) {
  const chars=[...name.trim()];
  if(!chars.length||name==='익명')return '익명';
  if(chars.some(c=>/[○●*]/.test(c)))return name;
  if(chars.length===1)return '*';
  const i=Math.floor(chars.length/2);
  chars[i]='*';
  return chars.join('');
}
