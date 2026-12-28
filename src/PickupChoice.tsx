'use client';
import {createContext,useContext,useState,type ReactNode} from 'react';
import {MapPin,Minus,Plus} from 'lucide-react';
import {pickupPath} from './pickupPath';
import region from './runtime/region.json';
import addresses from './runtime/location-addresses.json';
import {ProductPanel,useProductPanel} from './ProductCard';

const Choice=createContext({place:'',choose:(_place:string)=>{}});
export function PickupChoice({initial,children}:{initial?:string;children:ReactNode}){
  const [place,setPlace]=useState(region.locations.find(p=>p.toLowerCase().replaceAll(' ','-')===initial)??'');
  function choose(next:string){
    if(next&&!region.locations.includes(next))return;
    const url=new URL(window.location.href);
    url.searchParams.delete('pickup');
    if(next)url.searchParams.set('pickup',next.toLowerCase().replaceAll(' ','-'));
    // Change the current entry without adding a Back step for each selection.
    window.history.replaceState(null,'',url.href);
    setPlace(next);
  }
  return <Choice.Provider value={{place,choose}}>{children}</Choice.Provider>;
}
export function usePickupChoice(){return useContext(Choice)}
export function PickupLink({href,children}:{href:string;children:ReactNode}){
  const {place}=usePickupChoice();
  return <a href={pickupPath(href,place)}>{children}</a>;
}
export function ChooseLocation({name}:{name:string}){
  const selected=usePickupChoice().place===name;
  return <a className="choose-pickup" href={pickupPath('/menu',name)}
    aria-current={selected?'location':undefined}
    aria-label={selected?name+' selected, view menu':'Choose '+name+' for pickup'}>
    {selected?'Selected · View menu':'Choose this location'}
  </a>;
}
export function PlaceChoice({disabled=false}:{disabled?:boolean}){
  const {place,choose}=usePickupChoice();
  return <label className="place-choice">
    <span><MapPin size={18} aria-hidden="true"/>Preferred pickup</span>
    <select value={place} disabled={disabled} onChange={event=>choose(event.target.value)}>
      <option value="">Choose a location</option>
      {region.locations.map(p=><option key={p}>{p}</option>)}
    </select>
    {place&&<small>{(addresses as Record<string,string>)[place]}</small>}
  </label>;
}
export function Quantity({value,set,disabled=false}:{value:number;set:(value:number)=>void;disabled?:boolean}){
  return <div className="coffee-quantity" role="group" aria-label="Quantity">
    Quantity
    <div>
      <button type="button" aria-label="Decrease quantity" disabled={disabled||value<=1} onClick={()=>set(value-1)}><Minus size={18}/></button>
      <output aria-label="Selected quantity">{value}</output>
      <button type="button" aria-label="Increase quantity" disabled={disabled||value>=100} onClick={()=>set(value+1)}><Plus size={18}/></button>
    </div>
  </div>;
}
// This is an editable preference, never a cart or a promise of availability.
export function BrowseChoice({name}:{name:string}){
  const panel=useProductPanel();
  const [quantity,set]=useState(1);
  const {place}=usePickupChoice();
  if(!panel)return null;
  return <ProductPanel>
    <Quantity value={quantity} set={set}/>
    <PlaceChoice/>
    <div className="pickup-note" role="status">
      <strong>{quantity} × {name}{place?' · '+place:''}</strong>
      <p>Online ordering is unavailable. No items have been added to your cart.</p>
    </div>
  </ProductPanel>;
}
