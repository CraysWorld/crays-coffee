'use client';
import {createContext,useContext,useState,type ReactNode} from 'react';
import {photosByName} from './locationPhotos';
import {MapPin,Minus,Plus,Check} from 'lucide-react';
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
  return <div className="place-choice" role="group" aria-label="Preferred pickup">
    <div className="place-heading"><MapPin size={17} aria-hidden="true"/>Preferred pickup</div>
    <div className="place-options">
      {region.locations.map(name=>
        <button type="button" className="place-option" key={name} aria-pressed={place===name}
          disabled={disabled} onClick={()=>choose(place===name?'':name)}>
          <span className="place-picture">
            <img src={'/__crays-coffee/places/'+photosByName[name][0]} alt="" width="56" height="56"/>
            {place===name&&<Check size={16} aria-hidden="true" strokeWidth={3}/>}
          </span>
          {name}
        </button>)}
    </div>
    {place&&<small>{(addresses as Record<string,string>)[place]}</small>}
  </div>;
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
const usd=new Intl.NumberFormat('en',{style:'currency',currency:'USD',currencyDisplay:'code'});
export function BrowseChoice({priceMinor}:{priceMinor:number}){
  const panel=useProductPanel();
  const [quantity,set]=useState(1);
  if(!panel)return null;
  return <ProductPanel>
    <strong>{usd.format(priceMinor/100)}</strong>
    <details className="menu-ingredients">
      <summary>Ingredients &amp; allergens</summary>
      <p>Please ask a barista about ingredients and allergens before ordering.</p>
    </details>
    <Quantity value={quantity} set={set}/>
    <PlaceChoice/>
    <strong aria-live="polite" aria-atomic="true">Subtotal {usd.format(priceMinor*quantity/100)}</strong>
    <div className="menu-pickup-state">
      <p>Online ordering is currently unavailable.</p>
      <button type="button" disabled>Add to cart</button>
    </div>
  </ProductPanel>;
}
