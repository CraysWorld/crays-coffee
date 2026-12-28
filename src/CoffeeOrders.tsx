'use client';
import {useEffect,useState} from 'react';

type Order={code:string;created:number;amount:number;currency:'USD';quantity:number};
const hash='sha256:3f9ad60e770a6df2bd84c8027f480eac95ee640f5ccc6c2bc6268a339668348c';
const localTime=new Intl.DateTimeFormat('en-MY',{timeZone:'Asia/Kuala_Lumpur',
  day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});

async function history(signal:AbortSignal):Promise<Order[]>{
  const response=await fetch('/api/graphql',{method:'POST',credentials:'same-origin',cache:'no-store',signal,
    redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({
      operationName:'ClubMemberOwnCommerce',variables:{input:{contractVersion:'1.9.2'}},
      extensions:{persistedQuery:{version:1,sha256Hash:hash}}})});
  if(!response.ok)throw Error();
  const result=await response.json();
  const data=result.data?.clubMemberOwnCommerce;
  if(result.errors?.length||data?.schema!=='crays.member.coffee-order-history.v1')throw Error();
  const {orders}=JSON.parse(data.payloadJson);
  if(!Array.isArray(orders)||orders.length>10||!orders.every(o=>o&&typeof o.code==='string'&&
    o.code.trim()&&o.code.length<=200&&o.currency==='USD'&&o.created<8640000000000000&&
    [o.quantity,o.amount,o.created].every(n=>Number.isSafeInteger(n)&&n>0)))throw Error();
  return orders;
}

export function CoffeeOrders(){
  const [orders,setOrders]=useState<Order[]|'error'|'loading'>('loading');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let controller:AbortController|undefined;
    const load=()=>{
      controller?.abort();
      setOrders('loading');
      if(document.hidden)return;
      const request=controller=new AbortController();
      const timer=setTimeout(()=>request.abort(),15000);
      history(request.signal).then(value=>{
        if(controller===request)setOrders(value);
      }).catch(()=>{if(controller===request)setOrders('error')}).finally(()=>clearTimeout(timer));
    };
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)load()};
    load();
    window.addEventListener('pageshow',restore);
    document.addEventListener('visibilitychange',load);
    return ()=>{
      controller?.abort();
      controller=undefined;
      window.removeEventListener('pageshow',restore);
      document.removeEventListener('visibilitychange',load);
    };
  },[revision]);
  return <section className="coffee-history" aria-labelledby="coffee-history-title">
    <h2 id="coffee-history-title">Recent Coffee test orders</h2>
    {orders==='loading'?<p role="status">Checking your orders…</p>:
      orders==='error'?<div role="alert">We couldn’t load your Coffee orders. <button type="button"
        onClick={()=>setRevision(n=>n+1)}>Try again</button></div>:
      !orders.length?<p>No Coffee test orders yet.</p>:<>
        <p>Forest City · Up to 10 recent test orders. No pickup or payment confirmation.</p>
        <ol>{orders.map(order=><li key={order.code}>
          <div><strong>#{order.code}</strong><time dateTime={new Date(order.created).toISOString()}>
            {localTime.format(order.created)} MYT</time></div>
          <div><strong>USD {(order.amount/100).toFixed(2)}</strong>
            <span>{order.quantity} {order.quantity===1?'item':'items'}</span></div>
        </li>)}</ol>
      </>}
  </section>;
}
