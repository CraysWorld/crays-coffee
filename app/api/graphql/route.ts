import type {NextRequest} from 'next/server';
import {coffeeOrigin} from '../../../src/coffee-auth';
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
    const origin=coffeeOrigin(request.headers);
    if(!origin||process.env.CRAYS_GRAPHQL_ENABLED!=='true'||
      process.env.CRAYS_COFFEE_MEMBER_GRAPHQL_ENABLED!=='true')return unavailable();
    if(request.nextUrl.search||request.headers.get('origin')!==origin||
      request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json'){
      return Response.json({errors:[{message:'Invalid cart request.',extensions:{code:'BAD_USER_INPUT'}}]},
        {status:400,headers});
    }
    // Amplify's internal hostname is not the public storefront origin.
    const input=new Request(new URL('/api/graphql',origin),{
      method:'POST',headers:request.headers,signal:request.signal,body:request.body,duplex:'half'
    } as RequestInit);
    const {coffeeGraph}=await import('../../../src/runtime/shared-graph');
    const response=await coffeeGraph(input,origin,()=>getExactOidcServerSessionRead(request));
    response.headers.set('Cache-Control',headers['Cache-Control']);
    response.headers.set('Vary',headers.Vary);
    return response;
  }catch{return unavailable()}
}
