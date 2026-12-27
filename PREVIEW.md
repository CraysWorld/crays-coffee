# Coffee preview

Run npm ci with Node 22. Before npm run build, the private release workspace supplies the following read-only inputs from the matching Member release.

* Copy the original member-original-sdk/src/lib/member-commerce/coffee-public-commerce.ts and coffee-menu.json into src/runtime. Keep both server-only. The menu publication checks SKU, name and gross price against Vendure. It cannot provide a missing offer.
* Supply src/runtime/region.json with title, country, timezone, seller, slug and locations (an array of editorial names). A display name does not authorize pickup.
* Supply src/runtime/location-addresses.json from the same private release process. The server maps the published location names to verified public address lines or venue areas. This directory never authorizes checkout.
* Mount the approved public media in the ignored asset directories listed in .gitignore. Do not copy application credentials or customer data.
* Provide the existing commerce reader configuration only to the server. An unconfigured build must show the unavailable state and local navigation.

The Coffee UI keeps menu, cart and checkout review on this origin. Supply the original Member SDK cart exports in src/runtime/shared-cart and identical Member images in public/__crays-coffee/products. Only enable CRAYS_COFFEE_MEMBER_GRAPHQL_ENABLED when the existing CRAYS SSO, authenticated Member Coffee menu and persisted GraphQL operations are connected on this origin. No browser cart persistence. Payment and order submission remain unavailable until the seller and pickup are verified.

A static review of anonymous pages can only demonstrate layout, accessibility and navigation. Never upload a standalone server bundle as static hosting. An operational preview requires server rendering.

For local sign-in and return, supply the existing server-only Member Auth0 SDK as src/runtime/shared-auth. Bind the exact Coffee preview host to the Coffee application only when its configured base URL matches the preview origin. The existing issuer, Coffee client, secret and callback registration must be present on the server. No profile grants shopping rights by itself. Unconfigured builds retain the central account links. Check login, signup, sign-out, return to product and return to cart for the deployed host before enabling ordering.
