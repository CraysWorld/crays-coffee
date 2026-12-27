import 'server-only';
import {cache} from 'react';
import {loadCoffeePublicCommerce} from './runtime/coffee-public-commerce';
import {member} from './member';
import {publishedMenu} from './PublishedMenu';
import region from './runtime/region.json';

const menu=cache(loadCoffeePublicCommerce);

// Editorial place names are not store identifiers. Only the original directory
// may supply addresses and route a visitor into a store's published offer.
export async function Locations(){
  return <section className="places" id="locations">
    <p className="eyebrow">CRAYS Coffee · Malaysia</p>
    <h2>{region.title}</h2>
    <p>Pickup locations</p>
    <ul>{region.locations.map(place=><li key={place}><h3>{place}</h3>
      <span>Pickup not available</span></li>)}</ul>
    <a href={member.coffee}>View Coffee in CRAYS Member</a>
  </section>;
}

export async function Menu({slug}:{slug?:string}){
  const unavailable=<div className="intro" role="status">
    <p>We can’t verify the current menu here. Check Coffee in CRAYS Member.</p>
    <a href={member.coffee}>Open Member Coffee</a>
    <a href={member.cart}>View cart</a></div>;
  if(slug && slug!==region.slug)return unavailable;
  // The SDK validates the store directory as part of this same request.
  return publishedMenu(await menu(region.slug))??unavailable;
}
