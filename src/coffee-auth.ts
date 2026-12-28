import 'server-only';
import {pickupPath} from './pickupPath';
import region from './runtime/region.json';
import menu from './runtime/coffee-menu.json';
import {getAuth0RuntimeConfigState} from './runtime/shared-auth';

const origins=new Set(['https://www.crays.coffee','https://crays.coffee',
  'https://crays-coffee.d39pi9lr7xja4d.amplifyapp.com']);

export async function coffeeOrigin(headers:Pick<Headers,'get'>){
  // Only the Amplify server entry point installs this request-time binding.
  const runtime=process as NodeJS.Process & {craysCoffeeRuntime?:()=>Promise<void>};
  await runtime.craysCoffeeRuntime?.();
  const origin=process.env.AUTH0_COFFEE_BASE_URL;
  const host=headers.get('host');
  if(!origin||!origins.has(origin)||origin!=='https://'+host||
    (headers.get('x-forwarded-host')??host)!==host||
    (headers.get('x-forwarded-proto')??'https')!=='https')return null;
  const config=getAuth0RuntimeConfigState(origin);
  return config.application==='coffee'&&config.appBaseUrlConfigured&&config.baseUrlMatchesRequestOrigin&&
    config.domainConfigured&&config.clientIdConfigured&&config.clientSecretConfigured&&config.secretConfigured
    ?origin:null;
}

// Callback and login share exactly the same finite set of public destinations.
const shopping=[
  '/menu','/cart','/checkout','/preorder',
  ...menu.products.flatMap(item=>{
    const slug=item.sku.slice('CRAYS-COFFEE-'.length);
    return ['/checkout?item='+slug,'/menu#product-'+slug];
  }),
];
const destinations=new Set([
  '/','/preorder','/account/orders',...shopping,
  ...region.locations.flatMap(place=>[
    ...region.locations.map(location=>pickupPath('/preorder#'+location.toLowerCase().replaceAll(' ','-'),place)),
    '/preorder#'+place.toLowerCase().replaceAll(' ','-'),
    ...shopping.map(path=>pickupPath(path,place))
  ])
]);
export function coffeeReturn(value:unknown){
  return typeof value==='string'&&destinations.has(value)?value:'/menu';
}

// A signed-in stock read is actionable only with the shared cart transport.
export function coffeeCommerceEnabled(){
  return process.env.CRAYS_COFFEE_MEMBER_GRAPHQL_ENABLED==='true' &&
    process.env.CRAYS_GRAPHQL_ENABLED==='true';
}

// Installed only by the private Coffee preview host alongside the matching SDK.
// The resolver reconstructs ownership and reads the signed draft for each command.
export function coffeePickupHost(origin:string|null){
  if(!coffeeCommerceEnabled()||origin!=='https://crays-coffee.d39pi9lr7xja4d.amplifyapp.com')return null;
  const resolve=(process as NodeJS.Process & {craysCoffeePickupHost?:(owner:unknown)=>Promise<unknown>}).craysCoffeePickupHost;
  return typeof resolve==='function'?resolve:null;
}
