import {createElement, type ReactNode} from "react";
import {Navigation,Gallery} from "./Navigation";
import {Locations} from "./Storefront";

type ElementNode = string | {
  tag: string;
  attributes: Record<string, unknown>;
  children: ElementNode[];
};

// Render only the preserved trusted source tree. The added account anchor does
// not collect credentials or select roles; the common service owns both.
export function renderCoffeeNode(node: ElementNode, key: string): ReactNode {
  if (typeof node === "string") return node;
  const attributes: Record<string, unknown> = {...node.attributes, key};
  for (const name of ["href", "src"]) {
    const value = attributes[name];
    if (typeof value === "string" && value && !/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(value)) {
      Object.assign(attributes, {[name]: "/" + value});
    }
  }
  const children = node.children.map((child, index) => renderCoffeeNode(child, `${key}.${index}`));
  if(node.attributes.className==="floating-nav")return <Navigation key={key}/>;
  if(node.attributes.className==="fc-location")return <Locations key={key}/>;
  if(node.attributes.className==="culture-slider")return <Gallery key={key}/>;
  return createElement(node.tag, attributes, ...children);
}
