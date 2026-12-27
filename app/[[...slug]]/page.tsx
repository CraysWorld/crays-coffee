import type {Metadata} from "next";
import {notFound,permanentRedirect} from "next/navigation";
import {renderCoffeeNode} from "../../src/CoffeePageTree";
import {Menu, Locations} from "../../src/Storefront";
import {Navigation} from "../../src/Navigation";
import {member} from "../../src/member";
import pageData from "../../src/pages.generated.json";

export const dynamic='force-dynamic';
type Props={params:Promise<{slug?:string[]}>};
const notices:Record<string,string>={
  '/gift-cards':'Gift cards and top-ups are currently unavailable.',
  '/wallet-sign-up':'Wallet registration is currently unavailable.',
  '/contact':'For questions about CRAYS Coffee, email our team.',
  '/cart':'Your Coffee selections and other items share one CRAYS Member cart.',
  '/checkout':'Review your items in your CRAYS Member cart before payment.',
  '/account/orders':'Check your purchases in CRAYS Member.'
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
export default async function Page({params}:Props){
  const {slug}=await params;
  const {page,route}=resolve(slug);
  if(route==='/locations')permanentRedirect('/preorder');
  const notice=notices[route];
  const content=route==='/menu'?<Menu slug={slug?.[1]}/>:route==='/preorder'?<Locations/>:notice?
    <section className="intro"><p>{notice}</p>
      {route==='/cart'||route==='/checkout'?<a href={member.cart}>Open Member cart</a>:route==='/account/orders'?<a href={member.commerce}>Open Member commerce</a>:route==='/contact'?<a href="mailto:info@crays.coffee">info@crays.coffee</a>:<a href="/account">My account</a>}
      <a href="/menu">View menu</a></section>:null;
  if(!page.children.length)return <><main className="fc-panel"><h1>{page.title.split(' |')[0]}</h1>{content}</main><Navigation/></>;
  return <>{page.children.map((node,index)=>
    typeof node!=='string'&&node.tag==='main'&&content?
    <main key={index} className="fc-panel">{content}{node.children.map((n,i)=>renderCoffeeNode(n,String(i)))}</main>
    :renderCoffeeNode(node,String(index)))}</>;
}
