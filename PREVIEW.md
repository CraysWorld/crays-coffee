# Coffee preview

Run npm ci with Node 22. Before npm run build, the private release workspace supplies the following read-only inputs from the matching Member release.

* Copy the original member-original-sdk/src/lib/member-commerce/coffee-public-commerce.ts and coffee-menu.json into src/runtime. Keep both server-only. The menu publication checks SKU, name and gross price against Vendure. It cannot provide a missing offer.
* Supply src/runtime/region.json with title, country, timezone, seller, slug and locations (an array of editorial names). A display name does not authorize pickup.
* Mount the approved public media in the ignored asset directories listed in .gitignore. Do not copy application credentials or customer data.
* Provide the existing commerce reader configuration only to the server. An unconfigured build must show the unavailable state and the original Member links.

The Member shell controls product selection, sign-in, cart changes, payment and receipts. Check the original CoffeeShop product route and shared cart with the corresponding Member release. A navigation check alone cannot certify checkout.

A static review of anonymous pages can only demonstrate layout, accessibility and navigation. Never upload a standalone server bundle as static hosting. An operational preview requires server rendering.
