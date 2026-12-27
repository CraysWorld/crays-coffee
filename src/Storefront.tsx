import 'server-only';
import {cache} from 'react';
import {loadCoffeePublicCommerce,loadCoffeePublicStoreDirectory} from './runtime/coffee-public-commerce';
import {member,memberProduct} from './member';
import publication from './runtime/coffee-menu.json';
import region from './runtime/region.json';

const directory=cache(loadCoffeePublicStoreDirectory);
const menu=cache(loadCoffeePublicCommerce);

// Editorial place names are not store identifiers. Only the original directory
// may supply addresses and route a visitor into a store's published offer.
export async function Locations(){
  return <section className="places" id="locations">
    <p className="eyebrow">CRAYS Coffee · Malaysia</p>
    <h2>{region.title}</h2>
    <p>Pickup locations</p>
    <ul>{region.locations.map(place=><li key={place}><h3>{place}</h3>
      <span>Pickup not available</span></li>)}</ul>
    <a href={member.coffee}>View Coffee in CRAYS Member</a>
  </section>;
}

export async function Menu({slug}:{slug?:string}){
  const unavailable=<div className="intro" role="status">
    <p>We can’t verify the current menu here. Check Coffee in CRAYS Member.</p>
    <a href={member.coffee}>Open Member Coffee</a>
    <a href={member.cart}>View cart</a></div>;
  if(slug && slug!==region.slug)return unavailable;
  const data=await directory();
  const matches=data.stores.filter(s=>s.slug===region.slug);
  if(data.state!=='ready'||matches.length!==1)return unavailable;
  const offer=await menu(region.slug);
  const store=offer.selectedStore;
  const variants=offer.products.flatMap(p=>p.variants);
  // Public product information never grants cart rights. Member re-reads
  // Core, the warehouse binding and the Vendure offer before adding a line.
  if(!store||store.id!==matches[0].id||store.slug!==region.slug||
     store.countryCode!==region.country||store.timezone!==region.timezone||
     store.sellerLegalName!==region.seller||store.serviceState!=='open'||offer.state!=='ready'||
     !(Date.parse(offer.admissionUntil??'')>Date.now())||
     new Set(variants.map(v=>v.id)).size!==variants.length||
     new Set(variants.map(v=>v.sku)).size!==variants.length||
     variants.some(v=>{
       const rows=publication.products.filter(p=>p.sku===v.sku);
       return rows.length!==1||!memberProduct(v.sku)||!v.disclosure||
         v.disclosure.vendureProductVariantId!==v.id||rows[0].name!==v.disclosure.displayName||
         v.currencyCode!==publication.currency||v.priceWithTax!==rows[0].priceMinor||
         v.priceWithTax<=0||!Number.isSafeInteger(v.priceWithTax);
     }))return unavailable;
  const groups=Array.from(new Set(offer.products.map(p=>p.collections[0]?.name||'Coffee')));
  return <section className="places">
    <p>{store.displayName} · {store.sellerLegalName}</p>
    <p>{store.availabilityMessage}</p>
    {!variants.length&&<p>No products are currently available.</p>}
    {groups.map(group=><section key={group}><h2>{group}</h2>
      <div className="items">{offer.products.filter(p=>(p.collections[0]?.name||'Coffee')===group).flatMap(p=>p.variants.map(v=>{
        const info=v.disclosure!;
        const photo=v.featuredAsset?.preview??(p.variants.length===1?p.featuredAsset?.preview:null);
        const price=new Intl.NumberFormat('en',{style:'currency',currency:v.currencyCode,currencyDisplay:'code'}).format(v.priceWithTax/10**(new Intl.NumberFormat('en',{style:'currency',currency:v.currencyCode}).resolvedOptions().maximumFractionDigits??2));
        return <article key={v.id}>
          {photo?.startsWith('https://')&&<img src={photo} alt={info.displayName} loading="lazy"/>}
          <h3>{info.displayName}</h3><strong>{price}</strong>
          <details><summary>Ingredients &amp; options</summary>
            <p>{info.description}</p><p>{info.ingredientNames.join(', ')}</p>
            <p>Allergens: {info.allergenCodes.join(', ')||'No allergens listed'}</p>
            {info.modifierGroups.map(g=><p key={g.groupCode}>{g.displayName} · {g.options.map(o=>o.displayName).join(', ')}</p>)}
          </details>
          {v.stockLevel==='OUT_OF_STOCK'?<p>Unavailable for pickup</p>:
            <a href={memberProduct(v.sku)}>View in Member</a>}
        </article>;
      }))}</div></section>)}
  </section>;
}
