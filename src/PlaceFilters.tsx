'use client';
import {Children,useState,type ReactNode} from 'react';

export function PlaceFilters({groups,children}:{groups:string[];children:ReactNode}){
  const [filter,setFilter]=useState('All');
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
