'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight, ChevronDown, MapPin} from 'lucide-react';

import type {destination} from "./forestPlaces";
type Place={name:string;address:string;url:string;spot:ReturnType<typeof destination>};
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
  const area=places[active]?.spot?.area??"island";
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
    <div className="forest-map" data-area={area} role="group" aria-label="Forest City map">
      {places.map(({name,spot},i)=>spot?.area===area&&
        <button key={name} type="button" aria-label={'Show '+name} aria-pressed={active===i}
          title={name} style={{left:spot.x+'%',top:spot.y+'%'}} onClick={()=>show(i)}>
          <MapPin aria-hidden="true" size={42}/>
        </button>)}
      <a className="osm-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    </div>
  </>;
}
