import {headers} from 'next/headers';
import {coffeeOrigin,coffeeReturn} from '../../src/coffee-auth';
import {getExactOidcServerSessionRead} from '../../src/runtime/shared-auth';
import type {Metadata} from "next";
import Image from "next/image";
import {AccountEntry} from "../../src/account-entry/AccountEntry";
import {renderCoffeeNode} from "../../src/CoffeePageTree";
import pages from "../../src/pages.generated.json";
import styles from "./coffee-account-frame.module.css";

export const metadata: Metadata = {
  title: "Account & Sign-in | CRAYS Coffee",
  description: "One secure CRAYS account for your world, services and member support.",
  alternates: {canonical: "https://www.crays.coffee/account"},
};

export default async function AccountPage({searchParams}:{searchParams:Promise<{returnTo?:string|string[],interrupted?:string|string[]}>}) {
  const local=await coffeeOrigin(await headers());
  const {returnTo,interrupted}=await searchParams;
  const destination=coffeeReturn(returnTo);
  const logout=interrupted==='logout';
  const backLabel=destination.startsWith('/checkout?')?'Back to checkout':destination.startsWith('/preorder#')?'Back to location':destination.includes('#product-')?'Back to product':({
    '/':'Coffee home','/cart':'Back to cart','/checkout':'Back to checkout',
    '/account/orders':'Back to orders','/preorder':'Pickup locations'
  } as Record<string,string>)[destination.split('?')[0]]??'Back to menu';
  const login='/auth/login?returnTo='+encodeURIComponent(destination);
  const links={login,signup:login+'&screen_hint=signup',team:'https://member.crays.world/work/auth/login'};
  const retry='/account?returnTo='+encodeURIComponent(destination);
  const recovering=logout||interrupted==='login';
  const showReturn=local&&!recovering&&destination!=='/'&&destination!=='/menu';
  const signedIn=!recovering&&local&&(await getExactOidcServerSessionRead())?.status==='ready';
  const footer = pages["/"].children.find(node => typeof node !== "string" && node.tag === "footer");
  return <>
    <header className={styles.header}>
      <a href="/" aria-label="CRAYS Coffee home"><Image src="/assets/crays-logo-white.svg" alt="CRAYS" width={142} height={40} unoptimized/></a>
      <nav aria-label="Coffee account navigation">
        {showReturn ? <a href={destination}>{backLabel}</a> : <a href="/menu">Menu</a>}
        <a href="/">Coffee home</a>
      </nav>
    </header>
    {recovering?<main className={styles.recovery}>
      <section>
        <h1>{logout?'Sign-out incomplete':'Sign-in incomplete'}</h1>
        <p>{logout?'You may still be signed in. Check your account before leaving this device.':
          'You can return to Coffee or try signing in again. No order was placed.'}</p>
        <div>
          {local?<a href={logout?'/auth/logout':login}>{logout?'Try signing out again':'Try signing in again'}</a>:
            <a href={retry}>Go to account</a>}
          <a href={destination}>{backLabel}</a>
        </div>
      </section>
    </main>:<div className={styles.frame}><AccountEntry locale="en" links={links} header={null} unavailable={local?undefined:{retry,back:destination,backLabel}} destination={signedIn?destination:undefined}/></div>}
    {footer ? renderCoffeeNode(footer, "account.footer") : null}
  </>;
}
