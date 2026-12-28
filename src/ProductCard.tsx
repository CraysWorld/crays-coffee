'use client';
import {createContext,useContext,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,ArrowRight,ArrowUpRight,X} from 'lucide-react';

const Panel=createContext<HTMLElement|null>(null);
export function useProductPanel(){return useContext(Panel)}

// Move presentation only. The cart command and its submission lock stay mounted.
export function ProductPanel({children}:{children:ReactNode}){
  const panel=useContext(Panel);
  return panel?createPortal(children,panel):children;
}

export function ProductCard({name,src,eager,children}:{name:string;src:string;eager:boolean;children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null);
  const target=useRef<HTMLDivElement>(null);
  const [panel,setPanel]=useState<HTMLDivElement|null>(null);
  function move(delta:number){
    const cards=Array.from(dialog.current!.closest('.published-menu')!.querySelectorAll<HTMLButtonElement>('.product-open'));
    const index=cards.findIndex(card=>card.parentElement===dialog.current!.parentElement);
    if(index<0||cards.length<2)return;
    const next=cards[(index+delta+cards.length)%cards.length];
    dialog.current?.close();
    next.focus({preventScroll:true});
    next.click();
  }
  return <>
    <button className="menu-photo product-open" type="button" aria-label={'View '+name} aria-haspopup="dialog"
      onClick={()=>{setPanel(target.current);dialog.current?.showModal()}}>
      <img src={src} alt={name} width="480" height="480" loading={eager?'eager':'lazy'}/>
      <ArrowUpRight size={18} aria-hidden="true"/>
    </button>
    <h3>{name}</h3>
    <dialog className="product-sheet" aria-label={name} ref={dialog} onClose={e=>{if(!e.currentTarget.open)setPanel(null)}}
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}
      onKeyDown={e=>{if((e.target as Element).closest('select,input'))return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}>
      <div className="product-layout">
        <button className="product-close" type="button" aria-label="Close product" onClick={()=>dialog.current?.close()}><X/></button>
        {panel&&<img src={src} alt="" width="640" height="640"/>}
        <div className="product-copy">
          <div className="product-switch">
            <button type="button" aria-label="Previous product" onClick={()=>move(-1)}><ArrowLeft/></button>
            <span>Forest City</span>
            <button type="button" aria-label="Next product" onClick={()=>move(1)}><ArrowRight/></button>
          </div>
          <h3>{name}</h3>
          <div className="product-options" ref={target}/>
        </div>
      </div>
    </dialog>
    <Panel.Provider value={panel}>{children}</Panel.Provider>
  </>;
}
