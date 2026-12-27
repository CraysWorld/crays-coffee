'use client';
import {Children,useEffect,useState,type ReactNode} from 'react';

export function PlaceFilters({groups,children}:{groups:string[];children:ReactNode}){
  const [filter,setFilter]=useState('All');
  useEffect(()=>{
    // A hidden place must not remain the destination of the account link.
    if(filter!=='All'&&location.hash&&!document.getElementById(location.hash.slice(1))){
      history.replaceState(history.state,'',location.pathname+location.search);
      window.dispatchEvent(new Event('hashchange'));
    }
  },[filter]);
  const cards=Children.toArray(children).filter((_,i)=>filter==='All'||groups[i]===filter);
  return <>
    <div className="place-tools">
      <div role="group" aria-label="Filter locations">
        {['All',...new Set(groups)].map(label=>
          <button type="button" key={label} aria-pressed={filter===label}
            onClick={()=>setFilter(label)}>{label}</button>)}
      </div>
      <span aria-live="polite">{cards.length} {cards.length===1?'location':'locations'}</span>
    </div>
    <div className="place-list">{cards}</div>
  </>;
}
