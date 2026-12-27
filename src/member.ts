// Canonical routes from the Member shell. Member owns identity, cart and checkout.
const origin='https://member.crays.world';
export const member={
  coffee:origin+'/#/personal/coffee',
  cart:origin+'/personal/club#cart',
  commerce:origin+'/#/activity/commerce',
};
export function memberProduct(sku:string){
  return /^CRAYS-COFFEE-[A-Z0-9-]{1,100}$/.test(sku)?member.coffee+'/'+sku:undefined;
}
