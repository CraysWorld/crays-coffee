import Image from "next/image";
import {ArrowRight, CheckCircle2, UserRound} from "lucide-react";
import type {ReactNode} from "react";
import {accountAccessMessages, type ClubsLocale} from "./account-access-messages";
import styles from "./clubs-member-account.module.css";
import tokens from "./clubs-public-design-tokens.module.css";

export type AccountEntryLinks = Readonly<{
  login: string;
  signup: string;
  team: string;
}>;

export type AccountEntryProps = Readonly<{
  locale: ClubsLocale;
  /** The server auth adapter supplies validated transaction links, never user input. */
  links: AccountEntryLinks;
  destination?: string;
  unavailable?: Readonly<{retry: string; back: string; backLabel: string}>;
  /** The shared public shell owns real menu navigation and its accessible state. */
  header: ReactNode;
  footer?: ReactNode;
}>;

const steps = [
  ["Create account", "Use secure CRAYS sign-in for your guest or member profile."],
  ["Choose a location", "Find your preferred pickup point."],
  ["View orders", "Find invoices and receipts in CRAYS Member."],
  ["Get support", "Ask about an order or pickup."],
] as const;

/** Anonymous entry only. Authenticated routing and entitlements remain server-owned. */
export function AccountEntry({locale, links, header, footer,destination,unavailable}: AccountEntryProps) {
  const t = (text: string) => accountAccessMessages[locale][text] ?? text;

  return (
    <div className={tokens.theme}>
      {header}
      <main className={styles.account} lang={locale}>
        <section className={styles.signedOutHero}>
          <div className={styles.accountStory}>
            <Image
              alt={t("Forest City Marina Hotel and waterfront")}
              fill
              preload
              sizes="(max-width: 820px) 100vw, 62vw"
              src="/__crays-account/v1/forest-city-marina.jpg"
            />
            <div className={styles.storyShade} />
            <div className={styles.storyContent}>
              <p className={styles.kicker}>{t("COFFEE & MEMBERSHIP")}</p>
              <h1>{t("One CRAYS account for coffee, pickup and more.")}</h1>
              <p className={styles.lead}>
                {t("Use your existing CRAYS account for coffee and member services.")}
              </p>
              <ol className={styles.storySteps}>
                {steps.map(([title, body], index) => (
                  <li key={title}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <strong>{t(title)}</strong>
                    <p>{t(body)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className={styles.accessPanelWrap}>
            <div className={styles.accessPanel}>
              <UserRound size={32} aria-hidden />
              <p className={styles.kicker}>{t("CRAYS ACCOUNT")}</p>
              {destination?<><h2>Signed in to CRAYS</h2>
                <div className={styles.accessActions}>
                  <a className={styles.primaryAction} href={destination}>Continue shopping <ArrowRight size={17} aria-hidden /></a>
                  <a className={styles.secondaryAction} href="/cart">View cart</a>
                  <a className={styles.secondaryAction} href="/account/orders">Orders &amp; invoices</a>
                  <a className={styles.teamLogin} href="/auth/logout">Sign out</a>
                </div></>:unavailable?<>
                <h2>Coffee sign-in is temporarily unavailable</h2>
                <p>Try again or return to your selection. No order has been placed.</p>
                <div className={styles.accessActions}>
                  <a className={styles.primaryAction} href={unavailable.retry}>Try again <ArrowRight size={17} aria-hidden /></a>
                  <a className={styles.secondaryAction} href={unavailable.back}>{unavailable.backLabel}</a>
                  <a className={styles.teamLogin} href={links.team}>{t("Team Login")}</a>
                </div>
              </>:<>
              <h2>{t("Sign in to continue")}</h2>
              <p>{t("Use your CRAYS account to manage orders and access member support.")}</p>
              <div className={styles.accessActions}>
                <a className={styles.primaryAction} href={links.login}>
                  {t("Log in")} <ArrowRight size={17} aria-hidden />
                </a>
                <a className={styles.teamLogin} href={links.team}>{t("Team Login")}</a>
                <a className={styles.secondaryAction} href={links.signup}>
                  {t("Create account")}
                </a>
              </div>
              </>}
              <div className={styles.accessTrust}>
                <CheckCircle2 size={18} aria-hidden />
                <span>{t("Secure CRAYS sign-in. Signing in does not place an order.")}</span>
              </div>
            </div>
          </div>
        </section>
      </main>
      {footer}
    </div>
  );
}
