import 'server-only';
import {withCatalogRuntime} from './catalog-runtime';
import {cache} from 'react';
import {loadCoffeePublicCommerce} from './runtime/coffee-public-commerce';
import {shop} from './member';
import {browseMenu,publishedMenu} from './PublishedMenu';
import region from './runtime/region.json';

const menu=cache((slug:string)=>withCatalogRuntime(()=>loadCoffeePublicCommerce(slug)));

export {Locations} from './StoreDirectory';

export async function Menu({slug,pickupEnabled}:{slug?:string;pickupEnabled?:boolean}){
  const unavailable=<div className="intro" role="status">
    <p>The menu is temporarily unavailable. Please try again later.</p>
    <a href="/preorder">Pickup locations</a>
    <a href={shop.cart}>View cart</a></div>;
  if(slug && slug!==region.slug)return unavailable;
  // The SDK validates the store directory as part of this same request.
  const offer=await menu(region.slug);
  return publishedMenu(offer,pickupEnabled)??browseMenu(offer.state!=='not_configured');
}
