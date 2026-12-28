'use client';
import {productPhoto} from './productPhoto';
import {pickupPath} from './pickupPath';
import {PlaceChoice,Quantity,usePickupChoice} from './PickupChoice';
import {reviewPickup} from './coffeePickup';
import {ProductPanel,useProductPanel} from './ProductCard';
import {usePickupStatus,readStatus} from './usePickupStatus';
import {PickupReview,PickupQuote} from './PickupReview';
import {useCoffeeReview,review} from './useCoffeeReview';
import {Stock,MemberStock} from './MemberStock';
import region from './runtime/region.json';
import {useContext,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,RefreshCw,MapPin,ReceiptText,Minus,Plus,Trash2} from 'lucide-react';

type Line={variantReference?:string;name:string;sku:string;pickupStore?:string;quantity:number;totalMinorWithTax:number};
type Cart={state:string;recovery?:string;currency?:string;lines:readonly unknown[];clubSelection?:unknown;store:{slug:string};cartVersion?:number;receiptId?:string;selectionCatalogue?:unknown;pendingWrite?:{receiptId:string;expectedStockEditTotal?:number};
  nativeOrder?:{orderId:string;currency:string;lines:Line[];totalMinorWithTax:number}|null};
type Change={state:string;cart?:Cart};
type Item={variant:string;sku:string;unitGrossMinor:number};
export type Transport={
  findMemberSharedClubCart(includeAdjustment?:boolean):Promise<Cart|null>;
  resumeClubCartWrite(cart:Cart,catalogue:unknown,signal:AbortSignal):Promise<Change>;
  addCoffeeToSavedMemberCart(cart:Cart,input:Item&{quantity:number;intentId:string;signal:AbortSignal;beforeDispatch:()=>Promise<void>}):Promise<Cart>;
  editSavedClubCartLine(input:{displayed:Cart;storeSlug:string;expectedCartVersion:number;expectedReceiptId:string;
    reference:string;quantity:number|null;intentId:string;signal:AbortSignal;beforeDispatch:()=>void}):Promise<Change>;
};
const api=async():Promise<Transport>=>import('./runtime/shared-cart');
const usd=new Intl.NumberFormat('en',{style:'currency',currency:'USD',currencyDisplay:'code'});
const money=(n:number)=>usd.format(n/100);
const retailStore='crays-retail-forest-city';
const unavailable='We can’t load your cart right now. Please try again later.';
const expired='Your cart has expired. Add an item from the menu to start a new cart.';
const pendingMessage='Your quantity change needs a price check. Check the total before continuing.';
const uncertain='We couldn’t confirm the change. Review your cart before trying again.';
const changed='Your cart or the offer changed. Refresh to see the latest details.';

async function readCart(sdk:Transport,action:'view'|'add'='view'){
  const cart=await sdk.findMemberSharedClubCart();
  // Only an explicit addition can start over. The shared SDK re-reads Core's
  // replacement plan and checks the receipt and native order before success.
  if(action==='add'&&cart?.state==='expired'&&cart.recovery==='add_item_to_replace_expired_cart'&&
     cart.currency==='USD'&&!cart.pendingWrite&&!cart.nativeOrder&&!cart.clubSelection&&
     cart.lines.length===0&&cart.cartVersion===undefined&&cart.receiptId===undefined)return cart;
  return verifiedCart(cart);
}
function verifiedCart(cart:Cart|null){
  if(!cart||cart.pendingWrite)throw Error(unavailable);
  if(cart.state==='empty'&&!cart.nativeOrder)return cart;
  if(cart.state==='expired')throw Error(expired);
  if(cart.state!=='ready'||!cart.nativeOrder||cart.nativeOrder.currency!=='USD'||
    !cart.cartVersion||!cart.receiptId)throw Error(changed);
  return cart;
}
function message(e:unknown){
  if(e instanceof Error&&[changed,unavailable,expired,pendingMessage].includes(e.message))return e.message;
  return unavailable;
}

// No optimistic lines, saved intents or browser cart. The shared SDK plans,
// submits once and reads the authoritative order back before confirmation.
export function AddCoffee({pickupEnabled,item,until,name,image,low,packaged}:{pickupEnabled?:boolean;packaged:boolean;item:Item;until:number;name:string;image:string;low:boolean}){
  const stock=useContext(Stock);
  const row=typeof stock==='string'?undefined:stock.get(item.sku);
  const offer=row?.offer;
  const matched=row?.name===name&&row.image===image&&row.priceMinor===item.unitGrossMinor&&
    offer?.variantId===item.variant&&/^[1-9][0-9]{0,199}$/.test(item.variant);
  const connected=matched&&
    (offer.stock==='IN_STOCK'||offer.stock==='LOW_STOCK');
  const locked=useRef(false);
  const [status,setStatus]=useState<'ready'|'saving'|'added'|'unknown'|'failed'|'store'|'checking'|'sending'|'pending'|'checkout'|'check-order'|'mismatch'|'quantity'>('ready');
  const panel=useProductPanel();
  const [quantity,setQuantity]=useState(1);
  const {place}=usePickupChoice();
  const direct=!!pickupEnabled&&!!panel;
  const checkout=pickupPath('/checkout?item='+encodeURIComponent(item.sku.slice('CRAYS-COFFEE-'.length)),place);
  const [quote,setQuote]=useState<Awaited<ReturnType<typeof reviewPickup>>>();
  const request=useRef<AbortController|null>(null);
  const confirming=useRef(false);
  useEffect(()=>{
    if(!panel)return;
    const invalidate=()=>{
      if(!confirming.current){request.current?.abort();setQuote(undefined)}
    };
    document.addEventListener('visibilitychange',invalidate);
    return ()=>{
      document.removeEventListener('visibilitychange',invalidate);
      if(!confirming.current)request.current?.abort();
    };
  },[panel]);
  useEffect(()=>{
    if(!quote)return;
    const timer=setTimeout(()=>{if(!confirming.current){request.current?.abort();setQuote(undefined)}},
      Math.max(0,quote.validUntilMs-Date.now()));
    return ()=>clearTimeout(timer);
  },[quote]);

  // Continue the explicit product action only. Opening a URL never creates a draft.
  async function checkoutOne(cart:Cart){
    const {nativeOrder:order,receiptId,cartVersion}=cart;
    const lines=order?.lines.filter(l=>l.pickupStore===region.slug&&l.sku===item.sku)??[];
    const line=lines[0];
    if(!direct||!order||!receiptId||!cartVersion||lines.length!==1||line.quantity!==quantity||
        line.variantReference!==item.variant||line.name!==name||reviewIssue(line,stock)){
      window.location.assign(checkout);
      return;
    }
    const controller=new AbortController();
    request.current=controller;
    setStatus('checking');
    const timer=setTimeout(()=>controller.abort(),30000);
    try{
      if(!panel.closest('dialog')?.open||document.hidden)return;
      const prior=await readStatus(cart,controller.signal);
      controller.signal.throwIfAborted();
      if(prior==='unknown'||(prior!=='clear'&&(prior.pending||prior.matches.includes(item.variant)))){
        window.location.assign(checkout);
        return;
      }
      const expires=await review({...cart,nativeOrder:{...order,lines}},region.slug,controller.signal);
      controller.signal.throwIfAborted();
      if(Date.now()>=Math.min(expires,until))throw Error(changed);
      const next=await reviewPickup({preferredPickup:place||undefined,receiptId,cartVersion,currency:order.currency,lines},region.slug,controller.signal);
      if(!controller.signal.aborted)setQuote(next);
    }catch{controller.abort();if(place)setStatus('mismatch')}
    finally{clearTimeout(timer);setStatus(previous=>previous==='mismatch'?previous:'checkout')}
  }
  async function confirmOne(){
    const controller=request.current;
    if(!controller||controller.signal.aborted||confirming.current||!quote)return;
    if(Date.now()>=quote.validUntilMs){setQuote(undefined);return}
    confirming.current=true;
    setQuote(undefined);
    setStatus('sending');
    const timer=setTimeout(()=>controller.abort(),30000);
    try{await quote.confirm();setStatus('pending')}
    catch{setStatus('check-order')}
    finally{clearTimeout(timer)}
  }
  async function add(quick:boolean){
    if(locked.current||!connected)return;
    locked.current=true;
    setStatus('saving');
    let sent=false;
    try{
      const sdk=await api(),cart=await readCart(sdk,'add');
      if(Date.now()>=until)throw Error(changed);
      // A variant already assigned to Store cannot be moved by a Coffee add.
      if(cart?.nativeOrder?.lines.some(line=>line.pickupStore===retailStore&&
        line.variantReference===item.variant&&line.sku===item.sku)){
        setStatus('store');
        return;
      }
      // Reuse a saved line on quick checkout. Only Add to cart increments it.
      const existing=cart.nativeOrder?.lines.find(line=>line.variantReference===item.variant);
      if(quick&&existing){
        if(existing.pickupStore!==region.slug||existing.sku!==item.sku)throw Error(changed);
        if(existing.quantity!==quantity){setStatus('quantity');return}
        await checkoutOne(cart);
        return;
      }
      const updated=await sdk.addCoffeeToSavedMemberCart(cart,{...item,quantity,intentId:crypto.randomUUID(),
        signal:AbortSignal.timeout(45000),beforeDispatch:async()=>{
          if(Date.now()>=until)throw Error(changed);
          sent=true;
        }});
      if(quick){
        if(!verifiedCart(updated).nativeOrder?.lines.some(line=>line.pickupStore===region.slug&&
            line.variantReference===item.variant&&line.sku===item.sku))throw Error(changed);
        await checkoutOne(updated);
        return;
      }
      setStatus('added');
    }catch{setStatus(sent?'unknown':'failed')}
  }
  return <ProductPanel>{controls()}</ProductPanel>;
  function controls(){
    if(status==='quantity')return <div role="status"><p>Your cart has a different quantity. Review it before checkout.</p><a href={pickupPath('/cart',place)}>Review cart</a></div>;
    if(status==='mismatch')return <div role="status"><p>We couldn’t verify pickup and total. No order was placed.</p><a href={pickupPath('/cart',place)}>Review cart</a></div>;
    if(status==='checking'||status==='sending')return <p role="status">{status==='checking'?'Checking pickup and total…':'Saving your selection…'}</p>;
    if(status==='pending'||status==='check-order')return <div role="status">
      <p>{status==='pending'?'Test order saved. Payment pending. No pickup has been scheduled.':'Check your saved orders before trying again.'}</p>
      <a href="/account/orders">Check saved orders</a>
    </div>;
    if(status==='checkout'){
      if(connected&&panel&&quote&&!request.current?.signal.aborted)
        return <PickupQuote quote={quote} money={money} confirm={()=>void confirmOne()}/>;
      return <div role="status"><p>Review your saved item and current total in checkout.</p><a href={checkout}>Review checkout</a></div>;
    }
    if(stock==='login')return <a href={'/account?returnTo='+encodeURIComponent(pickupPath('/menu#product-'+item.sku.slice('CRAYS-COFFEE-'.length),place))}>Sign in to order</a>;
    if(stock==='loading')return <p>Checking availability…</p>;
    if(matched&&offer.stock==='OUT_OF_STOCK')return <p>{packaged?'Sold out':'Currently unavailable'}</p>;
    if(!connected)return <p>Ordering is temporarily unavailable.</p>;
    const limited=low||offer.stock==='LOW_STOCK';
    return <>
      {panel&&(status==='ready'||status==='saving')&&<>
        <Quantity value={quantity} set={setQuantity} disabled={status==='saving'}/>
        <PlaceChoice disabled={status==='saving'}/>
        <strong>Subtotal {money(item.unitGrossMinor*quantity)}</strong>
      </>}
      <div className="coffee-add" role="status">
      <p>{packaged?(limited?'Low stock':'In stock'):(limited?'Limited availability':'Available for pickup')}</p>
      {status==='ready'||status==='saving'?<div className="coffee-actions">
        <button type="button" disabled={status==='saving'} onClick={()=>add(true)}>{direct?'Review pickup & total':'Checkout this item'}</button>
        <button className="coffee-cart-add" type="button" disabled={status==='saving'} onClick={()=>add(false)}>
          {status==='saving'?'Adding…':'Add to cart'}</button>
      </div>:<>
        <p>{status==='store'?'Already in your cart for CRAYS Store pickup.':status==='added'?'Added to your cart.':status==='unknown'?uncertain:'This item couldn’t be added. Check your cart and refresh the menu.'}</p>
        {status==='added'?<a href={pickupPath('/checkout',place)}>Review order</a>:<a href={pickupPath('/cart',place)}>View cart</a>}</>}
    </div></>;
  }
}

type CartProps={checkout:boolean;product?:string;pickupEnabled?:boolean;store:string;connected:boolean;signedOut:boolean;children:React.ReactNode};
export function CoffeeCart(props:CartProps){
  const basket=<Basket {...props} connected={props.connected&&!props.signedOut}/>;
  return props.checkout?<MemberStock connected={props.connected&&!props.signedOut} store={region}>{basket}</MemberStock>:basket;
}

// This comparison is for review only. Core must still approve the final order.
function reviewIssue(line:Line,stock:React.ContextType<typeof Stock>){
  if(typeof stock==='string')return null;
  const row=stock.get(line.sku);
  if(!row?.offer||row.offer.variantId!==line.variantReference||row.name!==line.name)return 'Item changed';
  if(!['IN_STOCK','LOW_STOCK'].includes(row.offer.stock))return 'Unavailable for pickup';
  if(!Number.isSafeInteger(row.priceMinor)||row.priceMinor<=0||
     !Number.isSafeInteger(row.priceMinor*line.quantity)||
     row.priceMinor*line.quantity!==line.totalMinorWithTax)return 'Price changed';
  return null;
}

function Basket({checkout,product,pickupEnabled,store,connected,signedOut,children}:CartProps){
  const {place}=usePickupChoice();
  const stock=useContext(Stock);
  const [cart,setCart]=useState<Cart|null>(null);
  const [error,setError]=useState(connected?'':unavailable);
  // Keep the choice in this checkout only. Never remove unchecked lines from Member.
  const [choice,setChoice]=useState<{orderId?:string;refs:Map<string,Line>;changed:boolean;manual?:boolean}>();
  function acceptCart(next:Cart,confirmed?:{ref:string;quantity:number|null}){
    setCart(next);
    if(!checkout)return;
    const order=next.nativeOrder;
    // A public menu slug is only a selection hint. Require exactly one current
    // Coffee line and one unit. Never substitute another product after a change.
    const matches=product===undefined?null:order?.lines.filter(line=>
      line.pickupStore===store&&line.sku==='CRAYS-COFFEE-'+product)??[];
    setChoice(previous=>{
      const refs=new Map<string,Line>();
      let changed=previous?.changed??false;
      for(const line of order?.lines??[]){
        const ref=line.variantReference;
        if(!ref||line.pickupStore!==store)continue;
        if(!previous&&matches&&(matches.length!==1||matches[0]!==line||line.quantity!==1))continue;
        const prior=previous?.refs.get(ref);
        const quantity=confirmed?.ref===ref?confirmed.quantity:prior?.quantity;
        if(!previous||(previous.orderId===order?.orderId&&prior&&prior.sku===line.sku&&
            line.quantity===quantity&&prior.totalMinorWithTax/prior.quantity===line.totalMinorWithTax/line.quantity)){
          refs.set(ref,line);
        }else if(prior||previous.orderId!==order?.orderId){
          changed=true;
        }
      }
      return {orderId:order?.orderId,refs,changed,manual:previous?.manual??!!matches};
    });
  }
  const [attempt,setSubmission]=useState<'sending'|'pending'|'unknown'>();
  const status=usePickupStatus(checkout&&pickupEnabled&&cart?.nativeOrder?.lines.some(l=>l.pickupStore===store)
    &&attempt!=='sending'?cart:null,!!attempt);
  const [acknowledged,setAcknowledged]=useState<typeof choice>();
  const saved=typeof status==='object'&&status.pending?status.matches:undefined;
  const submission=(saved?'pending':typeof status==='string'?status:undefined)??(attempt==='sending'?attempt:attempt?'unknown':undefined);
  const [pendingEdit,setPendingEdit]=useState<Cart|null>(null);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const locked=useRef(false);
  const returnedDuringEdit=useRef(false);
  const [retry,setRetry]=useState(0);
  const orderHeading=useRef<HTMLHeadingElement>(null);
  function recheck(){
    orderHeading.current?.focus({preventScroll:true});
    orderHeading.current?.scrollIntoView({block:'start',behavior:'instant'});
    window.dispatchEvent(new Event('coffee:refresh-stock'));
    setRetry(n=>n+1);
  }
  useEffect(()=>{
    if(!connected)return;
    let active=true;
    let reading=false;
    let refreshRequested=false;
    async function discover(sdk:Transport){
      const next=await sdk.findMemberSharedClubCart(true);
      if(next?.pendingWrite&&next.selectionCatalogue){
        if(active&&!refreshRequested)setPendingEdit(next);
        throw Error(pendingMessage);
      }
      return verifiedCart(next);
    }
    // Member may have changed the same order while Coffee was in the background.
    // Re-read only. Never replay a command or race a pending edit.
    const load=async()=>{
      if(document.hidden)return;
      if(locked.current){returnedDuringEdit.current=true;return}
      if(reading){refreshRequested=true;return}
      refreshRequested=false;
      reading=true;
      setBusy(true);
      try{
        const sdk=await api();
        let data:Cart;
        try{
          data=await discover(sdk);
        }catch(e){
          // A brief outage during a tab switch can affect discovery. Retry only
          // this read, never an edit, price confirmation or order submission.
          if(!(e instanceof Error&&'code' in e&&e.code==='SHARED_CART_UNAVAILABLE'))throw e;
          if(!active||refreshRequested)return;
          setCart(null);
          await new Promise(resolve=>setTimeout(resolve,450));
          if(!active||refreshRequested)return;
          if(document.hidden)throw e;
          data=await discover(sdk);
        }
        if(active&&!refreshRequested){setPendingEdit(null);acceptCart(data);setError('');setNotice('')}
      }catch(e){
        if(active&&!refreshRequested){setCart(null);setError(message(e))}
      }finally{
        reading=false;
        if(active&&refreshRequested)void load();
        else if(active)setBusy(false);
      }
    };
    void load();
    const restore=(e:PageTransitionEvent)=>{if(e.persisted)window.location.reload()};
    window.addEventListener('pageshow',restore);
    window.addEventListener('focus',load);
    document.addEventListener('visibilitychange',load);
    return ()=>{
      active=false;
      window.removeEventListener('pageshow',restore);
      window.removeEventListener('focus',load);
      document.removeEventListener('visibilitychange',load);
    };
  },[connected,store,retry,checkout]);
  // Only an explicit customer action may resume a receipt-bound price check.
  // Never send the quantity command again, even if its response was lost.
  async function resumeEdit(){
    if(!pendingEdit?.pendingWrite||!pendingEdit.selectionCatalogue||busy||locked.current)return;
    locked.current=true;
    returnedDuringEdit.current=false;
    setBusy(true);
    try{
      const sdk=await api();
      const result=await sdk.resumeClubCartWrite(pendingEdit,pendingEdit.selectionCatalogue,AbortSignal.timeout(30000));
      if(result.state!=='confirmed'||!result.cart)throw Error(uncertain);
      const next=verifiedCart(result.cart);
      if(next.receiptId!==pendingEdit.pendingWrite.receiptId||next.cartVersion!==pendingEdit.cartVersion||
        next.store.slug!==pendingEdit.store.slug)throw Error(changed);
      setPendingEdit(null);
      setError('');
      setNotice('Quantity confirmed. Review your updated cart.');
      acceptCart(next);
      if(checkout)window.dispatchEvent(new Event('coffee:refresh-stock'));
    }catch{
      setError('We couldn’t verify the new total. Check again before continuing.');
    }finally{
      locked.current=false;
      setBusy(false);
      if(returnedDuringEdit.current)recheck();
    }
  }
  async function edit(line:Line,quantity:number|null){
    if(busy||locked.current||line.pickupStore!==store||!line.variantReference||!cart?.cartVersion||!cart.receiptId)return;
    locked.current=true;
    returnedDuringEdit.current=false;
    setNotice('');
    setBusy(true);
    let sent=false;
    try{
      const sdk=await api();
      const result=await sdk.editSavedClubCartLine({displayed:cart,storeSlug:cart.store.slug,
        expectedCartVersion:cart.cartVersion,expectedReceiptId:cart.receiptId,reference:line.variantReference,
        quantity,intentId:crypto.randomUUID(),signal:AbortSignal.timeout(45000),beforeDispatch:()=>{sent=true}});
      if(result.state==='pending'&&result.cart?.pendingWrite&&result.cart.selectionCatalogue){
        setPendingEdit(result.cart);
        setCart(null);
        setError(pendingMessage);
        return;
      }
      // First verify the receipt of our own edit before processing any
      // return from Member that occurred during confirmation.
      if(result.state!=='confirmed'||!result.cart)throw Error(uncertain);
      const next=verifiedCart(result.cart);
      const saved=next.nativeOrder?.lines.find(item=>item.variantReference===line.variantReference);
      if(next.store.slug!==cart.store.slug||next.cartVersion!==cart.cartVersion+1||
         (quantity===null?!!saved:saved?.quantity!==quantity||saved.sku!==line.sku||saved.pickupStore!==store))
        throw Error(uncertain);
      let current=next;
      while(returnedDuringEdit.current){
        returnedDuringEdit.current=false;
        const latest=await readCart(sdk);
        if(latest.store.slug!==next.store.slug||
           (latest.state==='ready'&&current.cartVersion!==undefined&&
             ((latest.cartVersion??0)<current.cartVersion||
             (latest.cartVersion===current.cartVersion&&latest.receiptId!==current.receiptId))))
          throw Error(changed);
        current=latest;
      }
      acceptCart(current,{ref:line.variantReference,quantity});
    }catch(e){
      // A conflict warrants a fresh read, never a second write.
      if(e instanceof Error&&'code' in e&&e.code==='CONFLICT'){
        try{
          const latest=await readCart(await api());
          if(latest.store.slug!==cart.store.slug)throw Error(changed);
          if(checkout)window.dispatchEvent(new Event('coffee:refresh-stock'));
          acceptCart(latest);
          setNotice('Your cart or item availability changed. Review the latest quantities below.');
          return;
        }catch{/* Keep the warning if the saved order cannot be verified. */}
      }
      setCart(null);
      setError(sent?uncertain:changed);
    }
    finally{locked.current=false;setBusy(false)}
  }
  const lines=cart?.nativeOrder?.lines??[];
  const items=lines.filter(line=>line.pickupStore===store);
  const retail=lines.filter(line=>line.pickupStore===retailStore);
  const orderId=cart?.nativeOrder?.orderId;
  const previousRefs=typeof status==='object'&&!status.pending?status.matches:undefined;
  // After a shared cart edit, default to the remaining items. Never add a
  // previously unchecked item, or override a customer's explicit choice.
  const refs=useMemo(()=>{
    if(!checkout||!choice||orderId!==choice.orderId)return undefined;
    if(!previousRefs||choice.manual)return choice.refs;
    const remaining=new Map(choice.refs);
    for(const ref of previousRefs)remaining.delete(ref);
    return remaining.size?remaining:choice.refs;
  },[checkout,choice,orderId,previousRefs]);
  const included=(line:Line)=>!refs||refs.has(line.variantReference??'');
  const selected=items.filter(included);
  const repeated=typeof status==='object'&&!status.pending&&choice!==acknowledged&&
    selected.some(line=>status.matches.includes(line.variantReference??''));
  const subtotal=selected.reduce((sum,line)=>sum+line.totalMinorWithTax,0);
  const issues=checkout?items.map(line=>reviewIssue(line,stock)):[];
  const affected=issues.some((issue,i)=>issue&&included(items[i]));
  const reviewCart=useMemo(()=>{
    if(!cart?.nativeOrder||!refs)return cart;
    const lines=cart.nativeOrder.lines.filter(line=>refs.has(line.variantReference??''));
    return {...cart,nativeOrder:{...cart.nativeOrder,lines}};
  },[cart,refs]);
  const verified=useCoffeeReview(checkout&&!repeated&&!submission&&!busy&&!error&&selected.length&&typeof stock!=='string'&&!affected?reviewCart:null,store);
  const checking=checkout&&(busy||stock==='loading'||verified==='checking');
  const unavailableOffer=checkout&&typeof stock==='string';
  const reviewReady=!checkout||(!checking&&!unavailableOffer&&!affected&&verified==='ready');
  const selectable=checkout&&!submission&&!!orderId&&(items.length>1||selected.length!==items.length);
  const hasItems=!!cart&&!error&&items.length>0;
  const failed=!signedOut&&!!error&&error!==expired;
  const reviewPickup=checkout&&pickupEnabled&&reviewReady&&selected.length>0&&hasItems&&cart?.receiptId&&cart.cartVersion&&cart.nativeOrder;
  const needsItems=!signedOut&&(error===expired||(!error&&!!cart&&!items.length));
  const destination=pickupPath(product?'/checkout?item='+product:checkout?'/checkout':'/cart',place);
  const login='/account?returnTo='+encodeURIComponent(destination);
  return <section className={signedOut?'coffee-basket basket-guest':'coffee-basket'} aria-label="Coffee pickup">
    <div>
      <h2 ref={orderHeading} tabIndex={-1}>{saved?'Your Coffee cart':'Your order'}<span>.</span></h2>
      {notice&&!error&&<p role="status">{notice}</p>}
      {signedOut?<div className="basket-login"><p>Sign in to see your shared CRAYS cart.</p><a className="order-primary" href={login}>Sign in <ArrowRight/></a></div>:
        error?<p role="status">{busy?'Checking your cart…':error}</p>:!cart?<p role="status">Checking your cart…</p>:
        !items.length?<p role="status">{lines.length?'No items for CRAYS Coffee pickup.':'Your Coffee cart is empty.'}</p>:
        <>{product!==undefined&&selectable&&!selected.length&&!choice?.changed&&<p role="status">
          Check the item and quantity before selecting it. Nothing is selected.
        </p>}
        {selectable&&<p role="status" className="coffee-selection">
          <span>{selected.length} of {items.length} selected.</span>
          {reviewReady&&selected.length>0&&<strong className="selection-amount">{money(subtotal)}</strong>}
          <span>{choice?.changed?'Your cart changed. Select the updated items to include them.':'Unchecked items stay in your cart.'}</span>
        </p>}
        {previousRefs&&!repeated&&<p className="prior-coffee">Previously saved items are marked below. <a href="/account/orders">Check saved orders</a></p>}
        <ul aria-busy={busy||checking}>{items.map((line,i)=>{
          const row=typeof stock==='string'?undefined:stock.get(line.sku);
          const ref=line.variantReference;
          return <li key={ref}>
            {selectable&&ref&&orderId&&<label className="coffee-select">
              <input type="checkbox" aria-label={'Include '+line.name+' in checkout'} disabled={busy||!!submission}
                checked={included(line)} onChange={event=>{
                  const next=new Map(refs);
                  if(event.target.checked)next.set(ref,line);else next.delete(ref);
                  setChoice({orderId,refs:next,changed:false,manual:true});
                }}/>
            </label>}
            {row?.name===line.name&&/^[a-z0-9-]+\.(avif|png|jpeg|webp|jpg)$/i.test(row.image)&&
              <img src={productPhoto(line.sku,row.image)} alt="" width="92" height="92"/>}
            <div className="line-name"><strong>{saved&&<>{line.quantity} × </>}{line.name}</strong>{!saved&&<p>Quantity {line.quantity}</p>}
              {ref&&previousRefs?.includes(ref)&&<small className="coffee-prior-label">Previously saved</small>}
            </div>
            {saved?<strong className={saved.includes(ref??'')?'coffee-saved':'coffee-later'}>
              {saved.includes(ref??'')?'In saved order':'In cart'}
            </strong>:<><div className="coffee-quantity">
              <button disabled={busy||!!submission||line.quantity<=1} aria-label={'Decrease '+line.name} onClick={()=>edit(line,line.quantity-1)}><Minus size={17}/></button>
              <span>{line.quantity}</span>
              <button disabled={busy||!!submission||line.quantity>=100||(checkout&&(!included(line)||!reviewReady||!!issues[i]))} aria-label={'Increase '+line.name} onClick={()=>edit(line,line.quantity+1)}><Plus size={17}/></button>
              <button disabled={busy||!!submission} aria-label={'Remove '+line.name} onClick={()=>edit(line,null)}><Trash2 size={17}/></button>
            </div>
            {!included(line)?<strong className="coffee-later">In cart</strong>:checkout&&!checking&&issues[i]?<strong className="line-issue" role="status">{issues[i]}</strong>:
              reviewReady&&<strong>{money(line.totalMinorWithTax)}</strong>}</>}
          </li>;
        })}</ul></>}
      {!checkout&&retail.length>0&&<section className="store-lines" aria-label="CRAYS Store pickup">
        <h3>CRAYS Store</h3>
        <p>These items stay in your cart when you check out at Coffee.</p>
        <ul aria-busy={busy}>{retail.map(line=><li key={line.variantReference}>
          <span>{line.quantity} × {line.name}</span>
          <strong>{money(line.totalMinorWithTax)}</strong>
        </li>)}</ul>
      </section>}
      {lines.length>items.length+(checkout?0:retail.length)&&<p>Other items in your CRAYS cart are unchanged.</p>}
      {hasItems?<a className="basket-more" href={pickupPath('/menu',place)}>Add more items</a>:
        needsItems&&<>
          {checkout&&<a className="basket-more" href={pickupPath('/menu',place)}>Choose items from the menu</a>}
          {children}
        </>}
    </div>
    <aside className="order-summary">
      <h3>Order summary</h3>
      {!submission&&!saved&&<PlaceChoice disabled={!!busy}/>}
      {submission?<div role="status">
        {submission==='checking'?'Checking your order status…':
         submission==='pending'?<>
           <p>Test order saved. Payment pending. No pickup has been scheduled.</p>
           <a className="order-primary" href="/account/orders">Check saved orders</a>
         </>:
         submission==='unknown'?<>
           <p>We couldn’t verify your order status. Check your orders before trying again.</p>
           <button className="order-primary" type="button" disabled={busy} onClick={recheck}>Check order status</button>
         </>:'Saving your selection…'}
      </div>:repeated&&hasItems?<div className="pickup-review">
        <p role="status">You already saved a test order with items in this selection. No payment or pickup has been confirmed.</p>
        <a className="order-primary" href="/account/orders">Check saved orders</a>
        <button type="button" className="review-another" disabled={busy}
          onClick={()=>setAcknowledged(choice)}>Review a new order</button>
      </div>:reviewPickup&&cart?.receiptId&&cart.cartVersion&&cart.nativeOrder?
        <PickupReview key={JSON.stringify([place,cart.receiptId,cart.cartVersion,store,selected.map(l=>[l.variantReference,l.quantity,l.totalMinorWithTax])])}
          store={store} money={money} onCommit={()=>setSubmission('sending')} onOutcome={setSubmission}
          selection={{preferredPickup:place||undefined,receiptId:cart.receiptId,cartVersion:cart.cartVersion,currency:cart.nativeOrder.currency,lines:selected}}/>:
      hasItems&&<>
        {!selected.length?<p role="status">Select an item to review your order.</p>:
          reviewReady?<p className="coffee-subtotal">Coffee subtotal <strong>{money(subtotal)}</strong></p>:
          checking?<p role="status">Checking prices and availability…</p>:
          stock==='login'?<a href={login}>Sign in to review your order</a>:
          verified==='expired'||verified==='failed'?<div role="status">
            <p>{verified==='expired'?'Your price check expired.':'We couldn’t verify your order. Check prices and availability again.'}</p>
            <button type="button" onClick={recheck}>Check again</button></div>:
          unavailableOffer?<div role="status"><p>Availability could not be checked.</p>
            <button type="button" onClick={recheck}>Check again</button></div>:
          <p role="status">Review the affected items in your cart before ordering.</p>}
        {busy&&!checkout&&<p role="status">Updating your cart…</p>}
        {checkout&&<p className="checkout-status" role="status">Pickup and payment are not available yet. No order has been placed.</p>}
      </>}
      {checkout&&!submission&&failed&&<p className="checkout-status" role="status">Payment is unavailable until we can verify your cart.</p>}
      {!signedOut&&(
        failed&&pendingEdit?<button type="button" className="order-primary" disabled={busy||!!submission} onClick={resumeEdit}>
          <RefreshCw size={18} aria-hidden="true"/>{busy?'Checking total…':'Check updated total'}
        </button>:
        failed?<button type="button" className="order-primary" disabled={busy||!!submission}
          onClick={()=>connected?recheck():window.location.reload()}>
          <RefreshCw size={18} aria-hidden="true"/>{busy?'Checking cart…':'Reload cart'}
        </button>:
        hasItems&&!checkout&&!busy?<a className="order-primary" href={pickupPath('/checkout',place)}>Review checkout <ArrowRight/></a>:
        !checkout&&needsItems?<a className="order-primary" href={pickupPath('/menu',place)}>View menu <ArrowRight/></a>:null)}
      {checkout&&<a className="order-back" href={pickupPath('/cart',place)}>Back to cart</a>}
      <div className="order-info"><MapPin aria-hidden="true"/><div><strong>{region.title}, Malaysia</strong>
        <a href={pickupPath('/preorder',place)}>Pickup locations</a></div></div>
      <div className="order-info"><ReceiptText aria-hidden="true"/><div><strong>{region.seller}</strong>
        <a href="/account/orders">Orders &amp; invoices</a></div></div>
    </aside>
    {signedOut&&children}
  </section>;
}
