'use client';
import {createContext,useEffect,useState,type ReactNode} from 'react';

type Listing={
  sku:string;name:string;image:string;priceMinor:number;
  offer:null|{variantId:string;stock:'IN_STOCK'|'LOW_STOCK'|'OUT_OF_STOCK'};
};
type Snapshot='loading'|'offline'|'login'|ReadonlyMap<string,Listing>;
export const Stock=createContext<Snapshot>('offline');

// One authenticated read for the entire menu. Member combines the Core
// warehouse binding with Vendure. This response never authorizes a write.
export function MemberStock({connected,store,children}:{
  connected:boolean;store:{slug:string;seller:string;country:string;timezone:string};children:ReactNode
}){
  const [snapshot,setSnapshot]=useState<Snapshot>(connected?'loading':'offline');
  useEffect(()=>{
    if(!connected)return;
    let active=true;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),8000);
    async function read():Promise<Snapshot>{
      const response=await fetch('/api/crays/member/coffee',{
        credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal
      });
      if(response.status===401)return 'login';
      if(!response.ok)return 'offline';
      const data=await response.json();
      if(data?.currency!=='USD'||data.store?.slug!==store.slug||data.store.seller!==store.seller||
        data.store.country!==store.country||data.store.timezone!==store.timezone||
        !Array.isArray(data.products))return 'offline';
      const listings=new Map<string,Listing>();
      for(const row of data.products){
        if(!row?.sku||listings.has(row.sku))return 'offline';
        listings.set(row.sku,row);
      }
      return listings;
    }
    void read().catch(()=>'offline' as const).then(result=>{
      clearTimeout(timer);
      if(active)setSnapshot(result);
    });
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)window.location.reload()};
    window.addEventListener('pageshow',restore);
    return ()=>{active=false;controller.abort();clearTimeout(timer);window.removeEventListener('pageshow',restore)};
  },[connected,store]);
  return <Stock.Provider value={snapshot}>{children}</Stock.Provider>;
}
