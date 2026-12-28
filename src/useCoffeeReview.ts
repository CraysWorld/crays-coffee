import {useEffect,useState} from 'react';

type ReviewCart={
  receiptId?:string;cartVersion?:number;
  nativeOrder?:{orderId:string;currency:string;lines:readonly {
    sku:string;variantReference?:string;quantity:number;totalMinorWithTax:number;pickupStore?:string;
  }[]}|null;
};
const hash='sha256:3f9ad60e770a6df2bd84c8027f480eac95ee640f5ccc6c2bc6268a339668348c';

export async function review(cart:ReviewCart,store:string,signal:AbortSignal){
  const {nativeOrder:order,receiptId,cartVersion}=cart;
  if(!order?.orderId||!receiptId||!cartVersion||order.currency!=='USD')throw Error();
  const lines=order.lines.filter(item=>item.pickupStore===store);
  if(!lines.length||new Set(lines.map(l=>l.variantReference)).size!==lines.length)throw Error();
  const items=lines.map(({variantReference,quantity,totalMinorWithTax})=>{
    const unit=totalMinorWithTax/quantity;
    if(!variantReference||!Number.isSafeInteger(quantity)||quantity<=0||!Number.isSafeInteger(unit)||unit<=0)throw Error();
    return [variantReference,quantity,unit] as const;
  });
  const [reference,quantity,expectedUnitGrossMinor]=items[0];
  const line={reference,quantity,expectedUnitGrossMinor,sku:lines[0].sku,
    expectedReceiptId:receiptId,expectedCartVersion:cartVersion,currency:order.currency};
  const single=items.length===1;
  const payload=single?{orderId:order.orderId,line}:{orderId:order.orderId,items,receiptId,cartVersion,currency:order.currency};
  const input={contractVersion:'1.9.0',pendingCommandJson:JSON.stringify(payload)};
  if(input.pendingCommandJson.length>1400)throw Error();
  const response=await fetch('/api/graphql',{method:'POST',credentials:'same-origin',cache:'no-store',
    signal,headers:{'content-type':'application/json'},body:JSON.stringify({operationName:'ClubMemberOwnCommerce',
      variables:{input},extensions:{persistedQuery:{version:1,sha256Hash:hash}}})});
  if(!response.ok)throw Error();
  const envelope=await response.json();
  const data=envelope.data?.clubMemberOwnCommerce;
  const schema=single?'crays.member.coffee-line-review.v1':'crays.member.coffee-basket-review.v1';
  if(envelope.errors?.length||data?.schema!==schema)throw Error();
  const result=JSON.parse(data.payloadJson);
  if(result.orderId!==order.orderId||result.currency!==order.currency||result.cartVersion!==cartVersion||
     result.receiptId!==receiptId||!Number.isSafeInteger(result.validUntilMs)||result.validUntilMs<=Date.now())throw Error();
  if(single){
    if(result.reference!==reference||result.quantity!==quantity||result.lineGrossMinor!==lines[0].totalMinorWithTax)throw Error();
  }else{
    const total=lines.reduce((sum,item)=>sum+item.totalMinorWithTax,0);
    if(!Number.isSafeInteger(total)||result.totalMinor!==total||!Array.isArray(result.lines)||result.lines.length!==items.length)throw Error();
    lines.forEach((item,index)=>{
      const checked=result.lines[index];
      if(checked?.reference!==item.variantReference||checked.quantity!==item.quantity||checked.totalMinor!==item.totalMinorWithTax)throw Error();
    });
  }
  return result.validUntilMs;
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
