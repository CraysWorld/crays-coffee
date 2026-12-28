'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Maximize2,X} from 'lucide-react';

export function Categories({names}:{names:string[]}){
  const [active,setActive]=useState(0);
  const links=useRef<HTMLElement>(null);
  useEffect(()=>{
    const nav=links.current!;
    const headings=names.map((_,i)=>document.getElementById('category-'+i));
    function sync(){
      const top=nav.getBoundingClientRect().bottom+60;
      let current=0;
      headings.forEach((h,i)=>{if(h&&h.getBoundingClientRect().top<=top)current=i});
      setActive(current);
    }
    sync();
    window.addEventListener('scroll',sync,{capture:true,passive:true});
    window.addEventListener('resize',sync);
    return ()=>{window.removeEventListener('scroll',sync,true);window.removeEventListener('resize',sync)};
  },[names]);
  return <nav className="menu-categories" aria-label="Menu categories" ref={links}>
    {names.map((name,i)=><a key={name} href={'#category-'+i} aria-current={active===i?'location':undefined}>{name}</a>)}
  </nav>;
}

export function Photo({name,src,eager,place=false}:{place?:boolean;name:string;src:string;eager:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [slide,setSlide]=useState<{name:string;src:string}|null>(null);
  function move(delta:number){
    if(!slide)return;
    const cards=Array.from(document.querySelectorAll<HTMLImageElement>('.menu-photo img'));
    const index=cards.findIndex(img=>img.alt===slide.name);
    const img=cards[(index+delta+cards.length)%cards.length];
    if(img)setSlide({name:img.alt,src:img.src});
  }
  return <>
    <button className="menu-photo" type="button" aria-label={'Enlarge '+name} aria-haspopup="dialog"
      onClick={()=>{setSlide({name,src});dialog.current?.showModal()}}>
      <img src={src} alt={name} width="480" height="480" loading={eager?'eager':'lazy'}/>
      <Maximize2 size={18} aria-hidden="true"/>
    </button>
    <dialog className="menu-lightbox" aria-label={place?'Location photos':'Product photos'} ref={dialog} onClose={()=>setSlide(null)}
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}
      onKeyDown={e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}>
      <button className="photo-close" aria-label="Close photo" onClick={()=>dialog.current?.close()}><X/></button>
      {slide&&<img src={slide.src} alt="" width="640" height="640"/>}
      <div>
        <button aria-label="Previous photo" onClick={()=>move(-1)}><ArrowLeft/></button>
        <strong aria-live="polite">{slide?.name}</strong>
        <button aria-label="Next photo" onClick={()=>move(1)}><ArrowRight/></button>
      </div>
    </dialog>
  </>;
}
