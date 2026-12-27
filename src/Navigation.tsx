'use client';
import {usePathname} from 'next/navigation';
import {useRef} from 'react';
import {shop} from './member';
import {Menu, UserRound, ShoppingBag, X} from 'lucide-react';

export function Navigation(){
  const path=usePathname();
  const account=['/menu','/cart','/preorder','/checkout','/account/orders'].includes(path)?'/account?returnTo='+encodeURIComponent(path):'/account';
  const dialog=useRef<HTMLDialogElement>(null);
  return <>
    <nav className="coffee-nav" aria-label="Coffee">
      <a href="/" aria-label="CRAYS Coffee home"><img width="92" height="31" src="/assets/crays-logo-white.svg" alt="CRAYS"/></a>
      <button aria-haspopup="dialog" aria-label="More pages" onClick={()=>dialog.current?.showModal()}><Menu size={21}/></button>
      <a href="/menu">Menu</a>
      <a href={account} aria-label="Account"><UserRound size={20}/><span>Account</span></a>
      <a href={shop.cart} aria-label="Coffee cart"><ShoppingBag size={20}/></a>
      <a href="/preorder">Pickup</a>
    </nav>
    <dialog aria-label="Coffee navigation" className="coffee-dialog" ref={dialog}>
      <button aria-label="Close navigation" onClick={()=>dialog.current?.close()}><X/></button>
      <a href="/menu">Menu</a><a href="/preorder">Pickup locations</a>
      <a href={account}>My account</a><a href={shop.cart}>Cart</a>
      <a href={shop.orders}>Orders</a><a href="/contact">Contact us</a>
      <a href="/sustainability">Sustainability</a><a href="/privacy-policy">Privacy</a>
    </dialog>
  </>;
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
