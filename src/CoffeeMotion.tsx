'use client';
import {type PointerEvent,type ReactNode} from 'react';
import {ArrowRight} from 'lucide-react';

function reset(event:PointerEvent<HTMLElement>){
  for(const name of ['crays-x','crays-y','crays-r','hero-img-x','hero-img-y','hero-overlay-x','hero-overlay-y'])
    event.currentTarget.style.removeProperty('--'+name);
}

function follow(event:PointerEvent<HTMLElement>){
  if(event.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const hero=event.currentTarget;
  const rect=hero.getBoundingClientRect();
  const x=(event.clientX-rect.left)/rect.width-.5;
  const y=(event.clientY-rect.top)/rect.height-.5;
  // Keep the photo subtle while the wordmark follows the pointer across the hero.
  const desktop=rect.width>=1024;
  hero.style.setProperty('--crays-x',x*(desktop?Math.min(168,rect.width*.089):36)+'px');
  hero.style.setProperty('--crays-y',y*(desktop?Math.min(90,rect.height*.22):24)+'px');
  hero.style.setProperty('--crays-r',x*(desktop?6:2)-1.5+'deg');
  hero.style.setProperty('--hero-img-x',x*-16+'px');
  hero.style.setProperty('--hero-img-y',y*-12+'px');
  hero.style.setProperty('--hero-overlay-x',50+x*8+'%');
  hero.style.setProperty('--hero-overlay-y',50+y*8+'%');
}

export function CoffeeHero({children}:{children:ReactNode}){
  return <section className="hero" aria-labelledby="hero-title" onPointerMove={follow}
    onPointerLeave={reset} onPointerCancel={reset}>{children}</section>;
}

export function CoffeeActions(){
  return <div className="catalyst-actions">
    <a className="coffee-menu-link" href="/menu">See Menu <ArrowRight aria-hidden="true"/></a>
  </div>;
}
