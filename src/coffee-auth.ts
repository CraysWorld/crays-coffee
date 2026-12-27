import 'server-only';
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

export function coffeeReturn(value:unknown){
  if(typeof value==='string'&&['/','/menu','/cart','/preorder','/checkout','/account/orders'].includes(value))return value;
  if(typeof value==='string'&&/^\/menu#product-[A-Z0-9-]{1,100}$/.test(value))return value;
  return '/menu';
}

// A signed-in stock read is actionable only with the shared cart transport.
export function coffeeCommerceEnabled(){
  return process.env.CRAYS_COFFEE_MEMBER_GRAPHQL_ENABLED==='true' &&
    process.env.CRAYS_GRAPHQL_ENABLED==='true';
}
