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

const memberLinks = Object.freeze({
  login: "https://member.crays.world/auth/login",
  signup: "https://member.crays.world/auth/login?screen_hint=signup",
  team: "https://member.crays.world/work/auth/login",
});

export default async function AccountPage({searchParams}:{searchParams:Promise<{returnTo?:string|string[]}>}) {
  const local=coffeeOrigin(await headers());
  const destination=coffeeReturn((await searchParams).returnTo);
  const login='/auth/login?returnTo='+encodeURIComponent(destination);
  const links=local?{login,signup:login+'&screen_hint=signup',team:memberLinks.team}:memberLinks;
  const signedIn=local&&(await getExactOidcServerSessionRead())?.status==='ready';
  const footer = pages["/"].children.find(node => typeof node !== "string" && node.tag === "footer");
  return <>
    <header className={styles.header}>
      <a href="/" aria-label="CRAYS Coffee home"><Image src="/assets/crays-logo-white.svg" alt="CRAYS" width={142} height={40} unoptimized/></a>
      <nav aria-label="Coffee account navigation"><a href="/menu">Menu</a><a href="/">Coffee home</a></nav>
    </header>
    <div className={styles.frame}><AccountEntry locale="en" links={links} header={null} centralOnly={!local} destination={signedIn?destination:undefined}/></div>
    {footer ? renderCoffeeNode(footer, "account.footer") : null}
  </>;
}
