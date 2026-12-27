import 'server-only';
import {cache} from 'react';
import {loadCoffeePublicCommerce} from './runtime/coffee-public-commerce';
import {member} from './member';
import {publishedMenu} from './PublishedMenu';
import region from './runtime/region.json';

const menu=cache(loadCoffeePublicCommerce);

export {Locations} from './StoreDirectory';

export async function Menu({slug}:{slug?:string}){
  const unavailable=<div className="intro" role="status">
    <p>We can’t verify the current menu here. Check Coffee in CRAYS Member.</p>
    <a href={member.coffee}>Open Member Coffee</a>
    <a href={member.cart}>View cart</a></div>;
  if(slug && slug!==region.slug)return unavailable;
  // The SDK validates the store directory as part of this same request.
  return publishedMenu(await menu(region.slug))??unavailable;
}
