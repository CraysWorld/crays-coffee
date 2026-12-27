'use client';
import {useEffect, useState, type ReactNode} from 'react';

// Only the public display deadline crosses the server boundary. The original
// Member service checks a fresh publication and cart before a purchase.
export function OfferWindow({until,children}:{until:number;children:ReactNode}){
  const [expired,setExpired]=useState(false);
  useEffect(()=>{
    let timer:number;
    function check(){
      window.clearTimeout(timer);
      const remaining=until-Date.now();
      setExpired(remaining<=0);
      if(remaining>0)timer=window.setTimeout(check,Math.min(remaining,2147483647));
    }
    check();
    window.addEventListener('pageshow',check);
    document.addEventListener('visibilitychange',check);
    return ()=>{
      window.clearTimeout(timer);
      window.removeEventListener('pageshow',check);
      document.removeEventListener('visibilitychange',check);
    };
  },[until]);
  if(expired)return <div role="status" className="intro">
    <p>Prices and pickup availability need to be checked again.</p>
    <a href="/menu">Refresh menu</a>
  </div>;
  return children;
}
