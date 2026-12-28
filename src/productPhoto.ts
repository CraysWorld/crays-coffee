// Display assets only. Preserve the catalogue image reference for offer comparisons.
export function productPhoto(sku:string,image:string){
  const key=sku.slice('CRAYS-COFFEE-'.length);
  const pack=key==='EVERYDAY-COFFEE-250G'?'250g':
    key==='EVERYDAY-COFFEE-1KG'?'1kg':
    key==='COLD-BREW-COFFEE-BAG'?'cold-brew':null;
  return '/__crays-coffee/products/'+(pack?'crays-'+pack+'.webp':image);
}
