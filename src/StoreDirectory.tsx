import {destination} from "./forestPlaces";
import {photosByName} from './locationPhotos';
import 'server-only';
import {withCatalogRuntime} from './catalog-runtime';
import {cache, Suspense} from 'react';
import {loadCoffeePublicStoreDirectory, type CoffeePublicStore} from './runtime/coffee-public-commerce';
import region from './runtime/region.json';
import {Photo} from './MenuBrowse';
import {ChooseLocation} from './PickupChoice';
import {PlaceFilters} from './PlaceFilters';
import {ArrowUpRight} from 'lucide-react';
import {ForestGuide} from './ForestGuide';
import addresses from './runtime/location-addresses.json';

const directory=cache(()=>withCatalogRuntime(loadCoffeePublicStoreDirectory));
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
  if(!store)return null;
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
export function Locations({photos=false}:{photos?:boolean}={}){
  if(photos)return <section className="pickup-guide" aria-label="Locations" id="locations">
    <Suspense fallback={null}><StoreInformation/></Suspense>
    <PlaceFilters groups={region.locations.map(name=>photosByName[name]?.[1]??'Other')}>
      {region.locations.map((place,i)=>{
        const address=(addresses as Record<string,string>)[place];
        const media=photosByName[place];
        const query=[media?.[2]??place,region.title,address,countryName].join(', ');
        return <article tabIndex={-1} key={place} id={place.toLowerCase().replaceAll(" ","-")}>
          {media&&<Photo place name={place==='Beach Club'?media[2]:place} src={'/__crays-coffee/places/'+media[0]} eager={i<5}/>}
          <div className="place-info">
            <h2>{place}</h2><address>{address}</address>
            <ChooseLocation name={place}/>
            <a href={destination(place)?.url??'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)}
               aria-label={'View '+(media?.[2]??place)+' on map'} rel="noreferrer" target="_blank">
              View map <ArrowUpRight size={18} aria-hidden="true"/>
            </a>
          </div>
        </article>;
      })}
    </PlaceFilters>
    <div className="place-end">
    <details><summary>Photo credits</summary>
      <a href="https://commons.wikimedia.org/wiki/File:Carnelian_Tower,_Forest_City_(cropped).jpg">Carnelian Tower · YankeeHo, crop by Rantsadan</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a><br/>
      <a href="https://www.fcmarinahotel.com/">Forest City Marina Hotel</a> · <a href="https://forestcitysfz.com/en/hotels">Forest City Golf Hotel</a> · <a href="https://forestcitysfz.com/en/tourism">Forest City coastline and Water Park</a>
    </details></div>
  </section>;
  const places=region.locations.map(name=>{
    const address=(addresses as Record<string,string>)[name];
    const query=[photosByName[name]?.[2]??name,region.title,address,countryName].join(', ');
    const spot=destination(name);return {name,address,spot,url:spot?.url??'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)};
  });
  return <section id="locations" className="forest-guide" aria-labelledby="forest-title">
    <ForestGuide places={places} title={region.title+', '+countryName}/>
    <Suspense fallback={null}><StoreInformation/></Suspense>
  </section>;
}
