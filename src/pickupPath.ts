// Only public location slugs travel with navigation. No quantities, orders or account data.
export function pickupPath(path:string,place:string){
  if(!place)return path;
  const [base,fragment]=path.split('#');
  return base+(base.includes('?')?'&':'?')+'pickup='+encodeURIComponent(place.toLowerCase().replaceAll(' ','-'))+
    (fragment?'#'+fragment:'');
}
