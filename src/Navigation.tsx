'use client';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import {usePickupChoice} from './PickupChoice';
import {pickupPath} from './pickupPath';
import {shop} from './member';
import {Menu, UserRoundCheck, UserRound, ShoppingBag, X, Coffee, UsersRound, MessagesSquare, Milk, Snowflake} from 'lucide-react';

export function Navigation({signedIn,product}:{signedIn:boolean;product?:string}){
  const {place}=usePickupChoice();
  const path=usePathname();
  const [fragment,setFragment]=useState('');
  useEffect(()=>{
    const sync=()=>{
      const card=document.getElementById(location.hash.slice(1));
      const selector=path==='/preorder'?'.place-list article':path==='/menu'?'.published-menu article':null;
      setFragment(selector&&card?.matches(selector)?location.hash:'');
    };
    sync();
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[path]);
  const account=['/menu','/cart','/preorder','/checkout','/account/orders'].includes(path)?'/account?returnTo='+encodeURIComponent(pickupPath(product?'/checkout?item='+product:path+fragment,place)):'/account';
  const [open,setOpen]=useState(false);
  const nav=useRef<HTMLElement>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    const dismiss=(event:Event)=>{
      if(!nav.current?.contains(event.target as Node))setOpen(false);
    };
    document.addEventListener('pointerdown',dismiss);
    document.addEventListener('focusin',dismiss);
    return ()=>{
      document.removeEventListener('pointerdown',dismiss);
      document.removeEventListener('focusin',dismiss);
    };
  },[open]);
  return <nav className="coffee-nav" aria-label="Coffee" ref={nav}
    onClick={event=>{if((event.target as Element).closest('a'))setOpen(false)}}
    onKeyDown={event=>{
      if(open&&event.key==='Escape'){setOpen(false);toggle.current?.focus()}
    }}>
      <a href="/" aria-label="CRAYS Coffee home"><img width="92" height="31" src="/assets/crays-logo-white.svg" alt="CRAYS"/></a>
      <button ref={toggle} aria-controls="coffee-pages" aria-expanded={open}
        aria-label={open?'Close navigation':'More pages'} onClick={()=>setOpen(!open)}>
        {open?<X size={21}/>:<Menu size={21}/>}
      </button>
      <div id="coffee-pages" hidden={!open}>
        <div>
          {path!=="/"&&<a href="/">Home</a>}
          <a href={pickupPath(shop.menu,place)}>Menu</a><a href={pickupPath('/preorder',place)}>Locations</a>
          <a href={account}>My account</a><a href={pickupPath(shop.cart,place)}>Cart</a>
          <a href={shop.orders}>Orders</a>
        </div>
        <div>
          <a href="/contact">Contact us</a><a href="/sustainability">Sustainability</a>
          <a href="/imprint">Imprint</a><a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-and-conditions">Terms &amp; Conditions</a>
        </div>
        <div className="coffee-social">
          {[
            ['instagram','Instagram','https://www.instagram.com/crays_circle/'],
            ['linkedin','LinkedIn','https://www.linkedin.com/company/crays/'],
            ['youtube','YouTube','https://www.youtube.com/@CraysCircle'],
            ['x','X','https://x.com/CraysCircle']
          ].map(([icon,label,url])=><a key={icon} href={url} target="_blank" rel="noopener noreferrer">
            <img width="20" height="20" src={'/assets/footer-icons/'+icon+'.svg'} alt={label}/>
          </a>)}
        </div>
      </div>
      {path==="/preorder"?<a href="/">Home</a>:<a href={pickupPath(shop.menu,place)}>Menu</a>}
      {path==="/"&&<a className="desktop-locations" href="#locations">Locations</a>}
      <a href={account} aria-label={signedIn?"Account, signed in":"Account"}
         title={signedIn?"Signed in to CRAYS":"Account"}>
        {signedIn?<UserRoundCheck size={22} color="#ffe12b"/>:<UserRound size={20}/>}
        <span>{signedIn?"Signed in":"Account"}</span>
      </a>
      <a href={pickupPath(shop.cart,place)} aria-label="Coffee cart"><ShoppingBag size={20}/></a>
      {path==="/"&&<a className="desktop-order" href={pickupPath(shop.menu,place)}>Order Now</a>}
      {path==="/preorder"?<a href={pickupPath(shop.menu,place)}>View menu</a>:<a href={pickupPath('/preorder',place)}>Pickup</a>}
    </nav>;
}

export function Gallery(){
  const ref=useRef<HTMLDivElement>(null);
  function move(direction:number){
    const row=ref.current;
    if(row)row.scrollBy({left:direction*(row.children[0].clientWidth+16)});
  }
  return <div className="coffee-gallery-wrap">
    <div className="gallery-arrows">
      <button aria-label="Previous photo" onClick={()=>move(-1)}>←</button>
      <button aria-label="Next photo" onClick={()=>move(1)}>→</button>
    </div>
    <div tabIndex={0} role="region" aria-label="Forest City gallery" className="coffee-images" ref={ref}>
      {[
        ['arrival','At the CRAYS welcome wall'],['friends','Friends at a community gathering'],
        ['talk','A speaker on stage'],['gym','Group training'],['audience','An audience at a talk'],
        ['stage','A CRAYS presentation'],['green','The CRAYS living wall']
      ].map(([file,alt])=><img key={file} loading="lazy" src={'/forest-city/'+file+'.webp'} alt={alt} width="640" height="720"/>)}
    </div>
  </div>;
}

const moments=[
  ['Craft','Coffee',Coffee],
  ['After','Work',MessagesSquare],
  ['Friends','& Coffee',UsersRound],
  ['Our','Baristas',Milk],
  ['Iced','Favorites',Snowflake],
] as const;

export function Moments(){
  const [active,select]=useState(2);
  const group=useRef<HTMLDivElement>(null);
  const pointer=useRef<{x:number;y:number}|null>(null);
  return <div className="moments">
    <header><p>Life at CRAYS</p><h2>Coffee among friends.</h2></header>
    <div className="moment-strip" role="group" aria-label="Coffee moments" ref={group}>
      {moments.map(([title,line,Icon],index)=>
        <button key={title} type="button" aria-pressed={active===index}
          onPointerMove={({pointerType,clientX:x,clientY:y})=>{
            // A resizing panel can pass under a stationary mouse during keyboard navigation.
            if(pointerType!=='mouse'||(pointer.current?.x===x && pointer.current.y===y))return;
            pointer.current={x,y};
            select(index);
          }}
          onFocus={()=>select(index)} onClick={()=>select(index)}
          onKeyDown={event=>{
            const last=moments.length-1;
            const target=({ArrowRight:(index+1)%moments.length,ArrowLeft:(index+last)%moments.length,
              Home:0,End:last} as Record<string,number>)[event.key];
            if(typeof target==='number'){
              event.preventDefault();
              group.current?.querySelectorAll('button')[target].focus();
            }
          }}>
          <Icon aria-hidden="true"/><span>{title}<br/>{line}</span>
        </button>)}
    </div>
  </div>;
}
