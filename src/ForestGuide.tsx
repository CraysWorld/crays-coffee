'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight, ChevronDown, MapPin} from 'lucide-react';

// Illustration coordinates only. These are never pickup IDs or navigation targets.
const points: Record<string,number[]>={
  'Carnelian Tower':[37,41], 'Marina Hotel':[58,32], 'Golf Hotel':[18,20],
  'Beach Club':[24,65], 'Water Park':[72,51]
};
type Place={name:string;address:string;url:string};
export function ForestGuide({places,title}:{places:Place[];title:string}){
  const [active,setActive]=useState(0);
  useEffect(()=>{
    try{
      const saved=sessionStorage.getItem('coffee.guide');
      const index=places.findIndex(p=>p.name===saved);
      if(index>=0)setActive(index);
    }catch{/* Storage is optional for browsing. */}
  },[places]);
  function show(index:number){
    setActive(index);
    try{sessionStorage.setItem('coffee.guide',places[index].name)}catch{}
  }
  return <>
    <div className="forest-list">
      <p>Locations</p><h2 id="forest-title">{title}</h2>
      {places.map(({name,address,url},i)=><div className="forest-row" key={name}>
        <h3><button type="button" aria-expanded={active===i} aria-disabled={active===i}
          aria-controls={'forest-address-'+i} onClick={()=>show(i)}>
          {active===i&&<MapPin size={22} aria-hidden="true"/>}{name}<ChevronDown aria-hidden="true"/>
        </button></h3>
        <div id={'forest-address-'+i} hidden={active!==i}>
          <address>{address}</address>
          <a target="_blank" rel="noreferrer" href={url} aria-label={'View '+name+' on Google Maps'}>View map <ArrowUpRight size={18} aria-hidden="true"/></a>
        </div>
      </div>)}
    </div>
    <div className="forest-map" role="group" aria-label="Illustrated location guide">
      {places.map(({name},i)=>{
        const point=points[name];
        return point&&<button key={name} type="button" aria-label={'Show '+name} aria-pressed={active===i}
          title={name} style={{left:point[0]+'%',top:point[1]+'%'}} onClick={()=>show(i)}>
          <span>{i+1}</span></button>
      })}
      <small>Illustration · Not to scale</small>
    </div>
  </>;
}
