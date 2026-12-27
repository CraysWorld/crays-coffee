'use client';
import {useState,type PointerEvent,type ReactNode} from 'react';
import {ArrowRight, Plus} from 'lucide-react';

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

const details=[
  ['Fast ritual','A quick coffee on the way to work or between classes. Find your nearest pickup spot in Locations.'],
  ['Balanced cup','The sweetness of milk softens the roast. Try a flat white for a stronger coffee taste or a latte for a creamier finish.'],
  ['Social fuel','Meeting friends in Forest City? Pick a spot together and share a coffee by the water.'],
];

export function CoffeeActions(){
  const [active,setActive]=useState<number|null>(null);
  return <div className="catalyst-actions" onKeyDown={event=>{if(event.key==='Escape')setActive(null)}}>
    <a className="coffee-menu-link" href="/menu">See Menu <ArrowRight aria-hidden="true"/></a>
    {details.map(([title],index)=><button key={title} type="button" aria-expanded={active===index}
      aria-controls={'coffee-detail-'+index} onClick={()=>setActive(active===index?null:index)}>
      {title}<Plus aria-hidden="true"/></button>)}
    {details.map(([title,copy],index)=><div key={title} id={'coffee-detail-'+index}
      hidden={active!==index}>{copy}</div>)}
  </div>;
}
