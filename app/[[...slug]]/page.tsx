import {ArrowLeft,MapPin} from 'lucide-react';
import {headers} from 'next/headers';
import {coffeeCommerceEnabled,coffeeOrigin,coffeePickupHost} from '../../src/coffee-auth';
import {getExactOidcServerSessionRead} from '../../src/runtime/shared-auth';
import type {Metadata} from "next";
import {notFound,permanentRedirect} from "next/navigation";
import {renderCoffeeNode} from "../../src/CoffeePageTree";
import {Menu, Locations} from "../../src/Storefront";
import {Navigation} from "../../src/Navigation";
import {CoffeeOrders} from '../../src/CoffeeOrders';
import {PickupChoice,PickupLink} from '../../src/PickupChoice';
import {CoffeeCart} from "../../src/Shop";
import region from "../../src/runtime/region.json";
import publication from '../../src/runtime/coffee-menu.json';
import pageData from "../../src/pages.generated.json";

export const dynamic='force-dynamic';
type Props={searchParams:Promise<{item?:string|string[];pickup?:string}>;params:Promise<{slug?:string[]}>};
const notices:Record<string,string>={
  '/gift-cards':'Gift cards and top-ups are currently unavailable.',
  '/wallet-sign-up':'Wallet registration is currently unavailable.',
  '/contact':'For questions about CRAYS Coffee, email our team.',
  '/account/orders':'Review your orders, invoices and receipts in CRAYS Member.'
};
function resolve(slug:string[]=[]){
  const route=slug.length===2&&slug[0]==='menu'?'/menu':'/'+slug.join('/');
  if(!Object.hasOwn(pageData,route))notFound();
  return {route,page:pageData[route as keyof typeof pageData]};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {slug}=await params;
  const {page}=resolve(slug);
  const canonical='https://www.crays.coffee/'+(slug??[]).map(encodeURIComponent).join('/');
  return {title:page.title,description:page.description,alternates:{canonical},
    openGraph:{title:page.title,images:['https://www.crays.coffee/assets/crays-logo-white.svg']}};
}
export default async function Page({params,searchParams}:Props){
  const {slug}=await params;
  const {page,route}=resolve(slug);
  if(route==='/locations')permanentRedirect('/preorder');
  // Keep the catalogue accessible if the account service is unavailable.
  const origin=await coffeeOrigin(await headers()).catch(()=>null);
  const session=origin?await getExactOidcServerSessionRead().catch(()=>null):null;
  const signedIn=session?.status==='ready';
  const item=route==='/checkout'?(await searchParams).item:undefined;
  if(item!==undefined&&(typeof item!=='string'||!publication.products.some(row=>row.sku==='CRAYS-COFFEE-'+item)))notFound();
  const basket=route==='/cart'||route==='/checkout';
  const host=signedIn&&(route==='/menu'||route==='/checkout'||route==='/account/orders')?coffeePickupHost(origin):null;
  const canReviewPickup=!!host&&(route!=='/account/orders'||typeof Reflect.get(host,'history')==='function')&&
    await import('../../src/runtime/shared-graph')
      .then(graph=>typeof Reflect.get(graph,'withCoffeePickupHost')==='function')
      .catch(()=>false);
  if(route==='/menu'||route==='/preorder'||basket){
    const pickup=route==='/preorder';
    const home=pageData['/'].children;
    const main=home.find(x=>typeof x!=='string'&&x.tag==='main');
    const hero=main&&typeof main!=='string'?main.children.find(x=>typeof x!=='string'&&x.attributes.className==='hero'):null;
    const footer=home.find(x=>typeof x!=='string'&&x.tag==='footer');
    return <PickupChoice initial={(await searchParams).pickup}><div className="coffee-scroll"><main className="coffee-catalog">
      <header className={pickup?"menu-cover pickup-cover":"menu-cover"}>
        {hero&&typeof hero!=='string'&&hero.children.map((node,i)=>typeof node!=='string'&&
          'className' in node.attributes&&['ticker','ghost-mark'].includes(String(node.attributes.className))?renderCoffeeNode(node,'menu-'+i):null)}
        <div className="menu-heading">
          <div className="menu-kicker"><a href="/"><ArrowLeft size={17} aria-hidden="true"/> Home</a>Be Long Here</div>
          <h1>{pickup?<><span>Pickup</span> Locations</>:<><span>Coffee</span> {basket?(route==='/cart'?'Cart':'Checkout'):'Menu'}</>}</h1>
          {pickup?<div className="pickup-city"><MapPin aria-hidden="true" size={17}/>{region.title}, Malaysia</div>:
            <PickupLink href="/preorder"><MapPin aria-hidden="true" size={17}/>{region.title}, Malaysia</PickupLink>}
        </div>
      </header>
      {basket?<CoffeeCart key={item??"cart"} product={item} checkout={route==='/checkout'} store={region.slug}
        pickupEnabled={canReviewPickup}
        signedOut={session?.status==='signed_out'} connected={coffeeCommerceEnabled()}>
        <section className="basket-discover" aria-label="From the menu">
          <h3>From the menu</h3>
          <div>{['Cherry Matcha Cloud','Cappuccino','Cold Brew'].map(name=>{
            const item=publication.products.find(row=>row.name===name);
            return item&&<PickupLink key={name} href={'/menu#product-'+item.sku.slice('CRAYS-COFFEE-'.length)}>
              <img src={'/__crays-coffee/products/'+item.image} alt="" width="280" height="280"/>
              {name}
            </PickupLink>;
          })}</div>
        </section>
      </CoffeeCart>:pickup?<Locations photos/>:<Menu pickupEnabled={canReviewPickup} slug={slug?.[1]}/>}
    </main>{footer&&renderCoffeeNode(footer,'menu-footer')}</div><Navigation signedIn={signedIn} product={item}/></PickupChoice>;
  }
  const notice=notices[route];
  const content=notice?
    <section className={route==='/account/orders'?'coffee-records':'intro'}>{route==='/account/orders'&&canReviewPickup&&<CoffeeOrders/>}<p>{notice}</p>
      {route==='/account/orders'?<>
        <a href="https://member.crays.world/personal/club#payments" referrerPolicy="no-referrer">Orders &amp; invoices in CRAYS Member</a>
        <a href="/cart">View cart</a></>:route==='/contact'?<a href="mailto:info@crays.coffee">info@crays.coffee</a>:<a href="/account">My account</a>}
      <a href="/menu">View menu</a></section>:null;
  if(!page.children.length)return <><main className="fc-panel"><h1>{page.title.split(' |')[0]}</h1>{content}</main><Navigation signedIn={signedIn}/></>;
  return <>{page.children.map((node,index)=>
    typeof node!=='string'&&node.tag==='main'&&content?
    <main key={index} className="fc-panel">{content}{node.children.map((n,i)=>renderCoffeeNode(n,String(i),signedIn))}</main>
    :renderCoffeeNode(node,String(index),signedIn))}</>;
}
