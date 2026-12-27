import type {NextRequest} from 'next/server';
import {coffeeOrigin} from '../../../../../src/coffee-auth';
import {getExactOidcServerSessionRead} from '../../../../../src/runtime/shared-auth';
import {coffeeStock} from '../../../../../src/runtime/shared-stock';

export const runtime='nodejs';
export const dynamic='force-dynamic';

// Only the original Member read can return an offer. The cart command
// must independently revalidate the customer, branch and offer.
export async function GET(request:NextRequest){
  return coffeeStock(request,async()=>{
    if(process.env.CRAYS_COFFEE_MEMBER_GRAPHQL_ENABLED!=='true'||!coffeeOrigin(request.headers))return null;
    return getExactOidcServerSessionRead(request);
  });
}
