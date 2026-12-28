import {useEffect,useState} from 'react';

type Cart={receiptId?:string|null;cartVersion?:number};
type Result='clear'|'unknown'|{pending:boolean;matches:string[]};
const hash='sha256:3f9ad60e770a6df2bd84c8027f480eac95ee640f5ccc6c2bc6268a339668348c';

export async function readStatus(cart:Cart,signal:AbortSignal):Promise<Result>{
  const {receiptId:receipt,cartVersion:version}=cart;
  if(!receipt||!version)return 'unknown';
  const response=await fetch('/api/graphql',{method:'POST',credentials:'same-origin',cache:'no-store',
    redirect:'error',signal,headers:{'content-type':'application/json'},
    body:JSON.stringify({operationName:'ClubMemberOwnCommerce',
      variables:{input:{contractVersion:'1.9.1',pendingCommandJson:JSON.stringify({receipt,version})}},
      extensions:{persistedQuery:{version:1,sha256Hash:hash}}})});
  if(!response.ok)return 'unknown';
  const envelope=await response.json();
  const data=envelope.data?.clubMemberOwnCommerce;
  if(envelope.errors?.length||data?.schema!=='crays.member.coffee-pickup-status.v1')return 'unknown';
  const {state,matches}=JSON.parse(data.payloadJson);
  if(state==='NO_RECEIPT')return 'clear';
  if((state==='PREVIOUS_SELECTION'||state==='PERSISTED_PENDING_PROVIDER')&&
    Array.isArray(matches)&&matches.length>0&&matches.length<=33&&new Set(matches).size===matches.length&&
    matches.every(ref=>typeof ref==='string'&&/^[1-9][0-9]{0,15}$/.test(ref))){
    return {pending:state==='PERSISTED_PENDING_PROVIDER',matches};
  }
  return 'unknown';
}

// A new cart read invalidates any prior answer, including a return from another tab.
export function usePickupStatus(cart:Cart|null,submitted:boolean){
  const [last,setLast]=useState<{cart:Cart;submitted:boolean;result:Result}>();
  useEffect(()=>{
    if(!cart)return;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    let active=true;
    readStatus(cart,controller.signal).catch(()=>'unknown' as const).then(result=>{
      if(active)setLast({cart,submitted,result});
    }).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;controller.abort();clearTimeout(timeout)};
  },[cart,submitted]);
  if(!cart)return undefined;
  if(last?.cart!==cart||last.submitted!==submitted)return 'checking';
  if(last.result==='clear')return submitted?'unknown':undefined;
  if(typeof last.result!=='string'&&!last.result.pending&&submitted)return 'unknown';
  return last.result;
}
