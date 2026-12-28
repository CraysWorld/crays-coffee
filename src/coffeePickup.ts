// Private Coffee preview. Only call review in response to an explicit selection.
type Item=Readonly<{variantReference?:string;quantity:number;totalMinorWithTax:number;pickupStore?:string}>
type Selection=Readonly<{preferredPickup?:string;receiptId:string;cartVersion:number;currency:string;lines:readonly Item[]}>
const hash='sha256:7c6b302b5ccc1684f9475cb8e1ead963d1c6a5e48df10932326bcfb6d93f65d5'
const positive=(n:number)=>Number.isSafeInteger(n)&&n>0
function changed():never {throw Error('Review your selection again.')}
async function command(transport:typeof fetch,input:object,schema:string,signal:AbortSignal){
  const res=await transport('/api/graphql',{method:'POST',credentials:'same-origin',cache:'no-store',signal,
    redirect:'error',headers:{'content-type':'application/json'},
    body:JSON.stringify({operationName:'ClubMemberCommerceCommand',
      variables:{input:{commandJson:JSON.stringify(input)}},extensions:{persistedQuery:{version:1,sha256Hash:hash}}})})
  if(!res.ok)changed()
  const envelope=await res.json()
  const result=envelope.data?.clubMemberCommerceCommand
  if(envelope.errors?.length||result?.schema!==schema||typeof result.payloadJson!=='string')changed()
  return JSON.parse(result.payloadJson)
}

export async function reviewPickup(selection:Selection,store:string,signal:AbortSignal,transport:typeof fetch=fetch){
  const {preferredPickup,receiptId:receipt,cartVersion:version,currency,lines}=structuredClone(selection)
  if(!store||!positive(version)||!receipt||currency!=='USD'||!lines.length||lines.length>33||
     new Set(lines.map(l=>l.variantReference)).size!==lines.length)changed()
  const requested=lines.map(({variantReference:variantId,quantity,totalMinorWithTax,pickupStore})=>{
    if(pickupStore!==store||!variantId||!positive(quantity)||quantity>100||!positive(totalMinorWithTax))changed()
    return {variantId,quantity}
  })
  const result=await command(transport,{action:'review-coffee-pickup',receipt,version,lines:requested,...(preferredPickup?{preferredPickup}:{})},
    'crays.member.coffee-pickup-review.v1',signal)
  const c=result?.confirmation
  const discountMinor=result?.discountMinor
  const subtotal=lines.reduce((sum,l)=>sum+l.totalMinorWithTax,0)
  if(c?.action!=='confirm-coffee-pickup'||c.receipt!==receipt||c.version!==version||c.currency!==currency||
     typeof c.orderId!=='string'||!/^[1-9][0-9]{0,15}$/.test(c.orderId)||
     typeof c.preflightId!=='string'||typeof c.preflightSha256!=='string'||!/^coffee-[a-f0-9]{64}$/.test(c.preflightId)||!/^[a-f0-9]{64}$/.test(c.preflightSha256)||
     !positive(subtotal)||!positive(c.totalMinor)||!Number.isSafeInteger(discountMinor)||discountMinor<0||
     subtotal-discountMinor!==c.totalMinor||!Array.isArray(result.lines)||result.lines.length!==lines.length)changed()
  for(const item of lines){
    const checked=result.lines.find((l:{variantId:string})=>l.variantId===item.variantReference)
    if(checked?.quantity!==item.quantity||!positive(checked.priceMinor)||checked.priceMinor*item.quantity!==item.totalMinorWithTax)changed()
  }
  const point=result.pickup
  const validUntilMs:number=result.validUntilMs
  if(!point||(preferredPickup&&preferredPickup!==point.name)||point.country!=='MY'||point.timezone!=='Asia/Kuala_Lumpur'||
     ![point.name,point.address,point.city,point.postalCode].every(s=>typeof s==='string'&&s.trim()&&s.length<=200)||
     !/^[0-9]{5}$/.test(point.postalCode)||!positive(point.start)||!positive(point.end)||point.end<=point.start||
     !positive(validUntilMs)||validUntilMs<=Date.now()||validUntilMs>point.end)changed()
  const pickup=Object.freeze({name:String(point.name),address:String(point.address),city:String(point.city),
    country:'MY',postalCode:String(point.postalCode),timezone:'Asia/Kuala_Lumpur',start:Number(point.start),end:Number(point.end)})
  signal.throwIfAborted()
  const {orderId,preflightId,preflightSha256,totalMinor}=c
  let sent=false
  return Object.freeze({pickup,validUntilMs,subtotal,discountMinor:discountMinor as number,totalMinor:totalMinor as number,currency,
    async confirm(){
      signal.throwIfAborted()
      if(sent||Date.now()>=validUntilMs)changed()
      sent=true
      const saved=await command(transport,{action:'confirm-coffee-pickup',receipt,version,orderId,preflightId,
        preflightSha256,totalMinor,currency},'crays.member.coffee-pickup-receipt.v1',signal)
      if(saved?.state!=='PERSISTED_PENDING_PROVIDER'||typeof saved.receipt!=='string'||!saved.receipt.trim())
        throw Error('Check your order status.')
      return {state:'PERSISTED_PENDING_PROVIDER' as const,receipt:saved.receipt as string}
    }
  })
}
