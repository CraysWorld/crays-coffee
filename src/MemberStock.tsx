'use client';
import {ProductPanel} from './ProductCard';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';

type Disclosure={description:string;ingredients:string[];allergens:string[]};
type Listing={
  disclosure?:Disclosure;
  sku:string;name:string;image:string;priceMinor:number;
  offer:null|(Disclosure & {variantId:string;stock:'IN_STOCK'|'LOW_STOCK'|'OUT_OF_STOCK'});
};
type Snapshot='loading'|'offline'|'login'|ReadonlyMap<string,Listing>;
export const Stock=createContext<Snapshot>('offline');

function sameList(current:string[],shown:string[]){
  return Array.isArray(current)&&current.length===shown.length&&current.every((v,i)=>v===shown[i]);
}

// A Member read may reflect a newer publication than the server-rendered page.
export function ProductDetails({sku,variantId,priceMinor,shown,children}:{
  sku:string;variantId:string;priceMinor:number;shown:Disclosure;children:ReactNode
}){
  const stock=useContext(Stock);
  const row=typeof stock==='string'?undefined:stock.get(sku);
  const current=row?.offer??row?.disclosure;
  // Once superseded, this page cannot supply current details on a later
  // timeout or sign-out. Only a new server render may clear the warning.
  const [superseded,setSuperseded]=useState('');
  const offerChanged=row?.offer&&(row.offer.variantId!==variantId||row.priceMinor!==priceMinor);
  const mismatch=!!current&&(current.description!==shown.description||
      !sameList(current.ingredients,shown.ingredients)||!sameList(current.allergens,shown.allergens));
  const warning=mismatch?'Product information has changed.':offerChanged?'The offer has changed.':'';
  useEffect(()=>{if(warning)setSuperseded(warning)},[warning]);
  if(superseded||warning){
    return <ProductPanel><div className="coffee-add" role="status"><p>{warning||superseded}</p>
      <button type="button" onClick={()=>window.location.reload()}>Refresh menu</button></div></ProductPanel>;
  }
  return children;
}

// One authenticated read for the entire menu. Member combines the Core
// warehouse binding with Vendure. This response never authorizes a write.
export function MemberStock({connected,store,children}:{
  connected:boolean;store:{slug:string;seller:string;sellerId:string;country:string;timezone:string};children:ReactNode
}){
  const [snapshot,setSnapshot]=useState<Snapshot>(connected?'loading':'offline');
  useEffect(()=>{
    if(!connected)return;
    let active=true;
    let refreshRequested=false;
    let pending:AbortController|undefined;
    async function read(signal:AbortSignal):Promise<Snapshot>{
      const response=await fetch('/api/crays/member/coffee',{
        credentials:'same-origin',cache:'no-store',redirect:'error',signal
      });
      if(response.status===401)return 'login';
      if(!response.ok)return 'offline';
      const data=await response.json();
      if(!store.sellerId||data?.store?.sellerId!==store.sellerId||data.currency!=='USD'||data.store?.slug!==store.slug||data.store.seller!==store.seller||
        data.store.country!==store.country||data.store.timezone!==store.timezone||
        !Array.isArray(data.products))return 'offline';
      const listings=new Map<string,Listing>();
      const variants=new Map<string,string>();
      for(const row of data.products){
        if(typeof row?.sku!=='string'||!row.sku||listings.has(row.sku))return 'offline';
        if(row.offer){
          const id=row.offer.variantId;
          if(typeof id!=='string'||!/^[1-9][0-9]{0,199}$/.test(id))return 'offline';
          const previous=variants.get(id);
          if(previous){
            // Preserve unrelated items while excluding all ambiguous offers.
            listings.set(previous,{...listings.get(previous)!,offer:null});
            listings.set(row.sku,{...row,offer:null});
            continue;
          }
          variants.set(id,row.sku);
        }
        listings.set(row.sku,row);
      }
      return listings;
    }
    async function refresh(){
      if(document.hidden)return;
      // A return from Member can invalidate an in-flight snapshot.
      if(pending){refreshRequested=true;return}
      refreshRequested=false;
      const controller=new AbortController();
      pending=controller;
      const timer=setTimeout(()=>controller.abort(),8000);
      setSnapshot('loading');
      try{
        const result=await read(controller.signal);
        if(active&&!refreshRequested)setSnapshot(result);
      }catch{
        if(active&&!refreshRequested)setSnapshot('offline');
      }finally{
        clearTimeout(timer);
        pending=undefined;
        if(active&&refreshRequested)void refresh();
      }
    }
    void refresh();
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)window.location.reload()};
    window.addEventListener('pageshow',restore);
    window.addEventListener('coffee:refresh-stock',refresh);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{
      active=false;
      pending?.abort();
      window.removeEventListener('pageshow',restore);
      window.removeEventListener('coffee:refresh-stock',refresh);
      window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);
    };
  },[connected,store]);
  useEffect(()=>{
    // WebKit can focus the fragment before the stock links settle above it.
    // Only correct a clipped card while it still owns the return focus.
    if(snapshot==='loading'||!location.hash.startsWith('#product-'))return;
    const card=document.getElementById(location.hash.slice(1));
    if(!card?.matches('.published-menu article'))return;
    const frame=requestAnimationFrame(()=>{
      if(document.activeElement!==card)return;
      const rect=card.getBoundingClientRect();
      if(rect.top<0&&rect.bottom>0)card.scrollIntoView({block:'start',behavior:'instant'});
    });
    return ()=>cancelAnimationFrame(frame);
  },[snapshot]);
  return <Stock.Provider value={snapshot}>{children}</Stock.Provider>;
}
