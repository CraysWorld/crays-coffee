import 'server-only';
import {cache, Suspense} from 'react';
import {loadCoffeePublicStoreDirectory, type CoffeePublicStore} from './runtime/coffee-public-commerce';
import region from './runtime/region.json';
import {shop} from './member';

const directory=cache(loadCoffeePublicStoreDirectory);
const countryName=new Intl.DisplayNames(['en'],{type:'region'}).of(region.country);

function regionalStore(stores:CoffeePublicStore[]){
  const [store]=stores.filter(item=>item.slug===region.slug);
  if(!store||store.countryCode!==region.country||store.timezone!==region.timezone||
     store.sellerLegalName!==region.seller||
     stores.filter(s=>s.id===store.id||s.slug===store.slug).length!==1)return null;
  return store;
}

const serviceLabels={
  open:'Store open',
  closed:'Store closed',
  paused:'Service paused',
  coming_soon:'Opening soon',
  unknown:'Store hours unconfirmed',
};

async function StoreInformation(){
  const data=await directory();
  const store=data.state==='ready'?regionalStore(data.stores):null;
  if(!store)return <p role="status">{data.state==='ready'
    ?'No store is listed for this region yet.'
    :'We can’t confirm the local store details right now.'}</p>;
  const directions=store.directionsUrl?new URL(store.directionsUrl):null;
  const showMap=directions?.protocol==='https:'&&!directions.username&&!directions.password;
  return <div className="store-information">
    <strong>{store.displayName}</strong>
    <p>{store.addressLine1}, {store.postalCode} {store.city}, {countryName}</p>
    <p>{serviceLabels[store.serviceState]}</p>
    {showMap&&<a href={directions.href} rel="noreferrer">Store directions</a>}
    {/* Core lists active profiles as unknown until the menu request checks admission. */}
    {(store.serviceState==='open'||store.serviceState==='unknown')&&
      <a href={'/menu/'+store.slug}>{store.serviceState==='open'?'View store menu':'Check menu availability'}</a>}
  </div>;
}

// The regional Store is not a pickup-point assignment. Never turn its address,
// hours or menu into five independent pickup promises.
export function Locations(){
  return <section className="places region-directory" id="locations">
    <p className="eyebrow">CRAYS Coffee<span> · </span><b>{countryName}</b></p>
    <h2>{region.title}</h2>
    <div className="directory-status"><Suspense fallback={<p role="status">Checking store details…</p>}>
      <StoreInformation/>
    </Suspense></div>
    <p className="location-heading">Planned pickup locations</p>
    <ul>{region.locations.map(place=><li key={place}><h3>{place}</h3>
      <span>Pickup unconfirmed</span></li>)}</ul>
    <a href={shop.menu}>View menu</a>
  </section>;
}
