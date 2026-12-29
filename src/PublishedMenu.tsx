import {productPhoto} from './productPhoto';
import 'server-only';
import {coffeeCommerceEnabled} from './coffee-auth';
import type {CoffeePublicCommerceModel} from './runtime/coffee-public-commerce';
import {MemberStock,ProductDetails} from './MemberStock';
import {BrowseChoice,PlaceChoice,PickupLink} from './PickupChoice';
import {AddCoffee} from './Shop';
import publication from './runtime/coffee-menu.json';
import region from './runtime/region.json';
import {ProductCard,ProductPanel} from './ProductCard';
import {Categories} from './MenuBrowse';
import {OfferWindow} from './OfferWindow';

const allergenLabels: Record<string, string> = {
  gluten: "Cereals containing gluten",
  crustaceans: "Crustaceans",
  eggs: "Eggs",
  fish: "Fish",
  peanuts: "Peanuts",
  soybeans: "Soybeans",
  milk: "Milk",
  nuts: "Tree nuts",
  celery: "Celery",
  mustard: "Mustard",
  sesame: "Sesame",
  sulphites: "Sulphur dioxide and sulphites",
  lupin: "Lupin",
  molluscs: "Molluscs",
};

function allergenLabel(code:string){
  return Object.hasOwn(allergenLabels,code)?allergenLabels[code]:code;
}

const prices=new Intl.NumberFormat('en',{style:'currency',currency:publication.currency,currencyDisplay:'code'});
const unit=10**(prices.resolvedOptions().maximumFractionDigits??2);
const money=(minor:number)=>prices.format(minor/unit);
const catalog=new Map(publication.products.map(item=>[item.sku,item]));
const categories=Array.from(new Set(publication.products.map(item=>item.category)));

type Product=typeof publication.products[number];
function card(row:Product,eager:boolean,children:React.ReactNode){
  return /^[a-z0-9-]+\.(avif|png|jpeg|webp|jpg)$/i.test(row.image)?
    <ProductCard src={productPhoto(row.sku,row.image)} name={row.name} eager={eager}>{children}</ProductCard>:
    <><div className="missing-photo">Photo unavailable</div><h3>{row.name}</h3>{children}</>;
}

// Menu prices are checked against the confirmed Forest City price list before packaging.
// Sale terms always require a fresh offer for this store.
export function browseMenu(configured:boolean){
  return <section className="published-menu">
    <PlaceChoice/><Categories names={categories}/>
    {categories.map((category,index)=><section key={category}>
      <div className="category-heading"><h2 id={'category-'+index} tabIndex={-1}>{category}</h2>
        {index===0&&<div className="browse-state"><p>Online ordering is unavailable. You can still browse the menu.</p>
          {configured?<PickupLink href="/menu">Refresh menu</PickupLink>:<PickupLink href="/preorder">Pickup locations</PickupLink>}</div>}
      </div>
      <div className="items">{publication.products.filter(row=>row.category===category).map((row,i)=>
        <article key={row.sku.slice('CRAYS-COFFEE-'.length)} id={'product-'+row.sku.slice('CRAYS-COFFEE-'.length)} tabIndex={-1}>
          {card(row,index===0&&i<4,<BrowseChoice priceMinor={row.priceMinor}/>)}
        </article>)}</div>
    </section>)}
  </section>;
}

export function publishedMenu(offer:CoffeePublicCommerceModel,pickupEnabled=false){
  const store=offer.selectedStore;
  const until=Date.parse(offer.admissionUntil??'');
  if(offer.state!=='ready'||!(until>Date.now())||!store||store.slug!==region.slug||
     store.countryCode!==region.country||store.timezone!==region.timezone||
     store.sellerLegalName!==region.seller||store.serviceState!=='open'||
     catalog.size!==publication.products.length)return null;

  // Use exactly the Member publication for the media and category order.
  const entries=offer.products.flatMap(p=>p.variants.map(variant=>({variant})));
  // The SDK validates the complete publication first. As in Member, only
  // unambiguous rows with a valid Vendure price and disclosure can be displayed.
  const skuCounts=new Map<string,number>();
  const variantCounts=new Map<string,number>();
  for(const {variant:v} of entries){
    skuCounts.set(v.sku,(skuCounts.get(v.sku)??0)+1);
    variantCounts.set(v.id,(variantCounts.get(v.id)??0)+1);
  }
  const bySku=new Map<string,typeof entries[number]>();
  for(const entry of entries){
    const v=entry.variant;
    const row=catalog.get(v.sku),info=v.disclosure;
    if(skuCounts.get(v.sku)!==1||variantCounts.get(v.id)!==1||
       !row||!/^CRAYS-COFFEE-[A-Z0-9-]{1,100}$/.test(v.sku)||!info||info.vendureProductVariantId!==v.id||
       row.name!==info.displayName||v.currencyCode!==publication.currency||
       v.priceWithTax<=0||!Number.isSafeInteger(v.priceWithTax)||
       info.modifierGroups.some(g=>g.minSelections>g.maxSelections||g.minSelections>g.options.length||
         g.options.some(o=>o.currencyCode!==v.currencyCode||!Number.isSafeInteger(o.priceDeltaMinor))))continue;
    bySku.set(v.sku,entry);
  }
  if(entries.length&&!bySku.size)return null;
  const groups=categories.map(category=>({
    category,rows:publication.products.filter(row=>row.category===category&&bySku.has(row.sku))
  })).filter(group=>group.rows.length);
  return <OfferWindow until={until}>
    <MemberStock connected={coffeeCommerceEnabled()}
      store={{slug:region.slug,seller:region.seller,sellerId:region.sellerId,country:region.country,timezone:region.timezone}}><section className="published-menu">
    <p>{store.displayName} · {store.sellerLegalName}</p>
    <p>{store.availabilityMessage}</p>
    {bySku.size<entries.length&&<p role="status">Some items are temporarily unavailable.</p>}
    {!groups.length&&<p role="status">No products are currently available.</p>}
    <PlaceChoice/>{groups.length>1&&<Categories names={groups.map(group=>group.category)}/>}
    {groups.map(({category,rows},index)=><section key={category}>
      <h2 id={'category-'+index} tabIndex={-1}>{category}</h2>
      <div className="items">{rows.map(row=>{
        const {variant:v}=bySku.get(row.sku)!;
        const info=v.disclosure!;
        const nutrition=info.nutrition;
        const packaged=category==='Products'||category==='Soft Drinks';
        const required=info.modifierGroups.some(g=>g.minSelections>0);
        return <article key={row.sku.slice('CRAYS-COFFEE-'.length)} id={'product-'+row.sku.slice('CRAYS-COFFEE-'.length)} tabIndex={-1}>
          {card(row,index===0&&rows.indexOf(row)<4,
          <ProductDetails sku={row.sku} variantId={v.id} priceMinor={v.priceWithTax}
            shown={{description:info.description,ingredients:info.ingredientNames,allergens:info.allergenCodes}}>
          <ProductPanel><strong>{money(v.priceWithTax)}</strong>
          <details><summary>Ingredients, allergens &amp; options</summary>
            <p>{info.description}</p><p>{info.ingredientNames.join(', ')}</p>
            <p>Allergens: {info.allergenCodes.map(allergenLabel).join(', ')||'No allergens listed'}</p>
            {nutrition.status==='released'&&info.publicDisclosureSnapshotSha256&&
              <div>
                <strong>Nutrition per {nutrition.servingQuantity} {nutrition.servingUnit==='item'&&nutrition.servingQuantity!==1?'items':nutrition.servingUnit}</strong>
                <p>Energy {nutrition.energyKj} kJ / {nutrition.energyKcal} kcal</p>
                <p>Fat {nutrition.fatG} g, of which saturates {nutrition.saturatesG} g</p>
                <p>Carbohydrate {nutrition.carbohydrateG} g, of which sugars {nutrition.sugarsG} g</p>
                <p>Protein {nutrition.proteinG} g · Salt {nutrition.saltG} g</p>
              </div>}
            {info.modifierGroups.map(g=><div key={g.groupCode}>
              <strong>{g.displayName} · {g.minSelections?'Required':'Optional'}</strong>
              {g.options.map(o=><p key={o.optionCode}>{o.displayName}
                {o.priceDeltaMinor!==0&&(' '+(o.priceDeltaMinor>0?'+':'')+money(o.priceDeltaMinor))}</p>)}
            </div>)}
          </details></ProductPanel>
          {v.stockLevel==='OUT_OF_STOCK'?<ProductPanel><p>{packaged?'Sold out':'Unavailable for pickup'}</p></ProductPanel>:
            required?<ProductPanel><p>Required options are unavailable for online pickup.</p></ProductPanel>:
            <AddCoffee pickupEnabled={pickupEnabled} packaged={packaged} name={row.name} image={row.image} low={v.stockLevel==='LOW_STOCK'}
              item={{sku:v.sku,variant:v.id,unitGrossMinor:v.priceWithTax}} until={until}/>}
          </ProductDetails>)}
        </article>;
      })}</div>
    </section>)}
  </section></MemberStock></OfferWindow>;
}
