import {withCatalogRuntime} from '../../../src/catalog-runtime';
import type {NextRequest} from 'next/server';
import {coffeeCommerceEnabled,coffeeOrigin,coffeePickupHost} from '../../../src/coffee-auth';
import {getExactOidcServerSessionRead} from '../../../src/runtime/shared-auth';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const headers={'Cache-Control':'private, no-store',Vary:'Cookie, Origin'};
function unavailable(){
  return Response.json({errors:[{message:'Cart unavailable.',extensions:{code:'UNAVAILABLE'}}]},
    {status:503,headers});
}

export async function POST(request:NextRequest){
  try{
    const origin=await coffeeOrigin(request.headers);
    if(!origin||!coffeeCommerceEnabled())return unavailable();
    if(request.nextUrl.search||request.headers.get('origin')!==origin||
      request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json'){
      return Response.json({errors:[{message:'Invalid cart request.',extensions:{code:'BAD_USER_INPUT'}}]},
        {status:400,headers});
    }
    // Amplify's internal hostname is not the public storefront origin.
    const input=new Request(new URL('/api/graphql',origin),{
      method:'POST',headers:request.headers,signal:request.signal,body:request.body,duplex:'half'
    } as RequestInit);
    const graph=await import('../../../src/runtime/shared-graph');
    const run=()=>withCatalogRuntime(()=>graph.coffeeGraph(input,origin,()=>getExactOidcServerSessionRead(request)));
    const host=coffeePickupHost(origin);
    const bind=Reflect.get(graph,'withCoffeePickupHost');
    const response:Response=host&&typeof bind==='function'?await bind(host,run):await run();
    response.headers.set('Cache-Control',headers['Cache-Control']);
    response.headers.set('Vary',headers.Vary);
    return response;
  }catch{return unavailable()}
}
