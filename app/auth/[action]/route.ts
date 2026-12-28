import {NextRequest} from 'next/server';
import {coffeeOrigin,coffeeReturn} from '../../../src/coffee-auth';
import {auth0} from '../../../src/runtime/shared-auth';

export const dynamic='force-dynamic';
export const runtime='nodejs';

async function handle(request:NextRequest){
  const headers={'Cache-Control':'private, no-store',Vary:'Cookie'};
  const action=request.nextUrl.pathname;
  if(!['/auth/login','/auth/logout','/auth/callback'].includes(action)||
    (request.method==='POST'&&action!=='/auth/callback'))return new Response(null,{status:404,headers});
  const unavailable=(result?:Response)=>{
    const logout=action==='/auth/logout';
    let destination=logout?'/':coffeeReturn(action==='/auth/login'?request.nextUrl.searchParams.get('returnTo'):null);
    const recovery=result?.headers.get('x-coffee-recovery');
    if(action==='/auth/callback' && recovery)destination=coffeeReturn(decodeURIComponent(recovery));
    const query=new URLSearchParams({interrupted:logout?'logout':'login',returnTo:destination});
    const response=new Response(null,{status:303,headers:{...headers,
      Location:'/account?'+query,'Referrer-Policy':'no-referrer'}});
    // Preserve SDK transaction cleanup without forwarding provider error details.
    for(const cookie of result?.headers.getSetCookie()??[])response.headers.append('Set-Cookie',cookie);
    return response;
  };
  try{
    const origin=await coffeeOrigin(request.headers);
    if(!origin)return unavailable();
    const url=new URL(action,origin);
    if(action==='/auth/callback')url.search=request.nextUrl.search;
    else{
      url.searchParams.set('returnTo',action==='/auth/logout'?origin:coffeeReturn(request.nextUrl.searchParams.get('returnTo')));
      if(action==='/auth/login'&&request.nextUrl.searchParams.get('screen_hint')==='signup')
        url.searchParams.set('screen_hint','signup');
    }
    const input=new NextRequest(url,{headers:request.headers,method:request.method,
      ...(request.method==='POST'?{body:await request.arrayBuffer()}:{})});
    const result=await auth0.middleware(input);
    if(!result.headers.has('location')||result.status>=400||result.headers.has('x-middleware-next'))return unavailable(result);
    if(action==='/auth/callback'&&result.headers.has('location')){
      const target=new URL(result.headers.get('location')!,origin);
      const path=target.pathname+target.search+target.hash;
      if(target.origin!==origin||target.username||target.password||coffeeReturn(path)!==path)return unavailable();
    }
    result.headers.set('Cache-Control',headers['Cache-Control']);
    return result;
  }catch{return unavailable()}
}
export {handle as GET,handle as POST};
