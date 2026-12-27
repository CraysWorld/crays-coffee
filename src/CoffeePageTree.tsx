import {CoffeeHero,CoffeeActions} from './CoffeeMotion';
import {headers} from "next/headers";
import {createElement, type ReactNode} from "react";
import {Navigation,Gallery,Moments} from "./Navigation";
import {Locations} from "./Storefront";

type ElementNode = string | {
  tag: string;
  attributes: Record<string, unknown>;
  children: ElementNode[];
};

// These figures are design samples, confined to the desktop preview.
async function PreviewTicker(){
  const host=(await headers()).get('host')?.split(':')[0];
  if(!['127.0.0.1','localhost','crays-coffee.d39pi9lr7xja4d.amplifyapp.com'].includes(host??''))return null;
  return <div className="ticker sample-ticker" aria-label="Preview with illustrative market values">
    <div className="ticker-track">{[0,1,2].map(n=>
      <span className="market-line" key={n} aria-hidden={n>0}>
        <span className="ticker-red">Coffee futures ▼ -2.1%</span>
        <span className="ticker-green">Inflation ▲ +2.7%</span>
        <span className="ticker-blue ticker-brand"><img className="ticker-favicon" src="/assets/crays-mark.svg" alt=""/>Cappuccino +0.0%</span>
        <span>Markets change. Our prices don't.</span>
      </span>)}</div>
    <label><input type="checkbox" aria-label="Pause ticker"/></label>
  </div>;
}

// Render only the preserved trusted source tree. The added account anchor does
// not collect credentials or select roles; the common service owns both.
export function renderCoffeeNode(node: ElementNode, key: string, signedIn=false): ReactNode {
  if (typeof node === "string") return node;
  const attributes: Record<string, unknown> = {...node.attributes, key};
  for (const name of ["href", "src"]) {
    const value = attributes[name];
    if (typeof value === "string" && value && !/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(value)) {
      Object.assign(attributes, {[name]: "/" + value});
    }
  }
  const children = node.children.map((child, index) => renderCoffeeNode(child, `${key}.${index}`, signedIn));
  if(node.attributes.className==="ticker")return [<PreviewTicker key={key+".sample"}/>,createElement(node.tag,attributes,...children)];
  if(node.attributes.className==="hero-label label-barrio")return <div key={key} className="hero-label label-barrio"><span>{children}</span><span>Club Rhythm</span></div>;
  if(node.attributes.className==="coffee-actions")return <CoffeeActions key={key}/>;
  if(node.attributes.className==="hero")return [<CoffeeHero key={key}>{children}</CoffeeHero>, <Moments key={key+".moments"}/>];
  if(node.attributes.className==="hero-img")return <picture key={key}>
    <source media="(min-width: 1024px)" srcSet="/assets/optimized/hero-main.jpg"/>
    <img className="hero-img" src={String(attributes.src)} alt="" fetchPriority="high" decoding="async"/>
  </picture>;
  if(node.attributes.className==="floating-nav")return <Navigation key={key} signedIn={signedIn}/>;
  if(node.attributes.className==="fc-location")return <Locations key={key}/>;
  if(node.attributes.id==="culture-title")return <h2 key={key} id="culture-title"><span className="headline-red-line">Belong Here,</span><br/>Live<br/>The Culture</h2>;
  if(node.attributes.className==="culture-slider")return <Gallery key={key}/>;
  return createElement(node.tag, attributes, ...children);
}
