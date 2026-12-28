// Named destinations checked in Google Maps, not individual coffee counters.
// Bounds match the north-up 1200 x 750 OpenStreetMap drawings.
export const views={
  island:{cx:103.59165,cy:1.33461,width:.00795},
  golf:{cx:103.5533661,cy:1.4107865,width:.011}
};
const locations:Record<string,[number,number,keyof typeof views,string]>={
  'Carnelian Tower':[1.3338586,103.5898245,'island','0x4d3fe30553f54ca2'],
  'Marina Hotel':[1.3359945,103.5938319,'island','0x959160d609527e29'],
  'Golf Hotel':[1.4107865,103.5533661,'golf','0x13e23dbc623758ff'],
  'Beach Club':[1.3338805,103.5935574,'island','0xbeb7cbed449cb410'],
  'Water Park':[1.3336264,103.5915131,'island','0x2de4d1c83377c9bd']
};
export function destination(name:string){
  const spot=locations[name];
  if(!spot)return null;
  const [lat,lon,area,cid]=spot;
  const {cx,cy,width}=views[area];
  return {area,x:50+100*(lon-cx)/width,y:50-160*(lat-cy)/width,
    url:'https://www.google.com/maps?cid='+BigInt(cid).toString()};
}
