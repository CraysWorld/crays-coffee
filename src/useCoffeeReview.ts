import {useEffect,useState} from 'react';

type ReviewCart={
  receiptId?:string;cartVersion?:number;
  nativeOrder?:{orderId:string;currency:string;lines:readonly {
    sku:string;variantReference?:string;quantity:number;totalMinorWithTax:number;pickupStore?:string;
  }[]}|null;
};
const hash='sha256:3f9ad60e770a6df2bd84c8027f480eac95ee640f5ccc6c2bc6268a339668348c';

async function review(cart:ReviewCart,store:string,signal:AbortSignal){
  const {nativeOrder:order,receiptId,cartVersion}=cart;
  if(!order?.orderId||!receiptId||!cartVersion||order.currency!=='USD')throw Error();
  const lines=order.lines.filter(item=>item.pickupStore===store);
  if(!lines.length||new Set(lines.map(l=>l.variantReference)).size!==lines.length)throw Error();
  let until=Infinity;
  for(const item of lines){
    const {variantReference:reference,sku,quantity,totalMinorWithTax}=item;
    const expectedUnitGrossMinor=totalMinorWithTax/quantity;
    if(!reference||!Number.isSafeInteger(expectedUnitGrossMinor)||expectedUnitGrossMinor<=0)throw Error();
    const line={reference,sku,quantity,expectedCartVersion:cartVersion,expectedReceiptId:receiptId,
      expectedUnitGrossMinor,currency:order.currency};
    const input={contractVersion:'1.9.0',pendingCommandJson:JSON.stringify({orderId:order.orderId,line})};
    const response=await fetch('/api/graphql',{method:'POST',credentials:'same-origin',cache:'no-store',
      signal,headers:{'content-type':'application/json'},body:JSON.stringify({operationName:'ClubMemberOwnCommerce',
        variables:{input},extensions:{persistedQuery:{version:1,sha256Hash:hash}}})});
    if(!response.ok)throw Error();
    const envelope=await response.json();
    const data=envelope.data?.clubMemberOwnCommerce;
    if(envelope.errors?.length||data?.schema!=='crays.member.coffee-line-review.v1')throw Error();
    const result=JSON.parse(data.payloadJson);
    if(result.orderId!==order.orderId||result.reference!==reference||result.quantity!==quantity||
       result.currency!==order.currency||result.cartVersion!==cartVersion||result.receiptId!==receiptId||
       result.lineGrossMinor!==totalMinorWithTax||!Number.isSafeInteger(result.validUntilMs))throw Error();
    until=Math.min(until,result.validUntilMs);
  }
  if(until<=Date.now())throw Error();
  return until;
}

export function useCoffeeReview(cart:ReviewCart|null,store:string){
  const [check,setCheck]=useState<{cart:ReviewCart;store:string;state:'failed'|'ready'|'expired'}>();
  useEffect(()=>{
    if(!cart){setCheck(undefined);return}
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),30000);
    let active=true,expiry:ReturnType<typeof setTimeout>|undefined;
    review(cart,store,controller.signal).then(until=>{
      if(!active)return;
      setCheck({cart,store,state:'ready'});
      expiry=setTimeout(()=>setCheck({cart,store,state:'expired'}),Math.min(2147483647,until-Date.now()));
    }).catch(()=>{if(active)setCheck({cart,store,state:'failed'})}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;controller.abort();clearTimeout(timeout);clearTimeout(expiry)};
  },[cart,store]);
  if(!cart)return 'idle';
  return check?.cart===cart&&check.store===store?check.state:'checking';
}
