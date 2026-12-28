'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,MapPin} from 'lucide-react';
import {reviewPickup} from './coffeePickup';

type Quote=Awaited<ReturnType<typeof reviewPickup>>;
type Props={selection:Parameters<typeof reviewPickup>[0];store:string;money:(n:number)=>string;
  onCommit:()=>void;onOutcome:(state:'pending'|'unknown')=>void};
const localTime=new Intl.DateTimeFormat('en-MY',{timeZone:'Asia/Kuala_Lumpur',
  day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});

export function PickupReview({selection,store,money,onCommit,onOutcome}:Props){
  const [state,setState]=useState<'ready'|'checking'|'failed'|'expired'|'sending'|Quote>('ready');
  const controller=useRef<AbortController|null>(null);

  useEffect(()=>()=>controller.current?.abort(),[]);
  useEffect(()=>{
    if(typeof state==='string')return;

    const timer=setTimeout(()=>setState('expired'),Math.max(0,state.validUntilMs-Date.now()));
    return ()=>clearTimeout(timer);
  },[state]);
  async function check(){
    if(controller.current&&!controller.current.signal.aborted)return;
    const request=new AbortController();
    controller.current=request;
    setState('checking');
    const timer=setTimeout(()=>request.abort(),30000);
    try{
      const quote=await reviewPickup(selection,store,request.signal);
      if(!request.signal.aborted)setState(quote);
    }catch{
      request.abort();
      setState('failed');
    }finally{clearTimeout(timer)}
  }
  async function confirm(quote:Quote){
    const active=controller.current;
    if(!active||active.signal.aborted)return;
    if(Date.now()>=quote.validUntilMs){setState('expired');return}
    controller.current=null;
    onCommit();
    setState('sending');
    const timer=setTimeout(()=>active.abort(),30000);
    try{
      await quote.confirm();
      onOutcome('pending');
    }catch{onOutcome('unknown')}
    finally{clearTimeout(timer)}
  }
  if(typeof state==='string'){
    if(state==='checking'||state==='sending')return <p role="status">{state==='checking'?'Checking pickup and total…':'Saving your selection…'}</p>;
    return <div className="pickup-review">
      {state==='failed'&&<p role="alert">We couldn’t verify pickup. Check your selection and try again.</p>}
      {state==='expired'&&<p role="status">Your price check expired. Check the latest total.</p>}
      <button type="button" className="order-primary" onClick={()=>{if(state==='expired')controller.current?.abort();void check()}}>
        Review pickup &amp; total <ArrowRight size={19} aria-hidden="true"/>
      </button>
    </div>;
  }
  return <PickupQuote quote={state} money={money} confirm={()=>void confirm(state)}/>;
}

export function PickupQuote({quote,money,confirm}:{quote:Quote;money:Props['money'];confirm:()=>void}){
  const title=useRef<HTMLParagraphElement>(null);
  useEffect(()=>{title.current?.focus()},[quote]);
  const {pickup,subtotal,discountMinor,totalMinor}=quote;
  return <div className="pickup-review">
    <div className="order-info"><MapPin aria-hidden="true"/><div>
      <p tabIndex={-1} ref={title}><strong>{pickup.name}</strong></p>
      <p>{pickup.address}, {pickup.postalCode} {pickup.city}</p>
      <p>{localTime.formatRange(pickup.start,pickup.end)} MYT</p>
    </div></div>
    <dl>
      <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
      {discountMinor>0&&<div><dt>Discount</dt><dd>−{money(discountMinor)}</dd></div>}
      <div><dt>Total</dt><dd>{money(totalMinor)}</dd></div>
    </dl>
    <p>Test order only. No payment or pickup will be made.</p>
    <button className="order-primary" type="button" onClick={confirm}>Confirm test order</button>
  </div>;
}
