// NOAA-style approximate solar coordinates, geometric elevation, UTC input.
const rad=Math.PI/180;
export function solarPosition(ms:number,lat:number,lon:number){
 const jd=ms/86400000+2440587.5, n=jd-2451545;
 const L=(280.460+0.9856474*n)%360, g=(357.528+0.9856003*n)*rad;
 const e=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*rad, ob=(23.439-0.0000004*n)*rad;
 const ra=Math.atan2(Math.cos(ob)*Math.sin(e),Math.cos(e)), dec=Math.asin(Math.sin(ob)*Math.sin(e));
 const h=((280.46061837+360.98564736629*n+lon)*rad-ra)%(2*Math.PI), p=lat*rad;
 return {elevation:Math.asin(Math.max(-1,Math.min(1,Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(h))))/rad,azimuth:(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(p)-Math.tan(dec)*Math.cos(p))/rad+540)%360};
}
export function solarEvents(start:number,lat:number,lon:number){
 const thresholds=[-6,-4,-0.833,6]; const events:{ms:number;level:number;rising:boolean}[]=[];
 for(let t=start;t<start+86400000;t+=300000){const end=Math.min(t+300000,start+86400000),a=solarPosition(t,lat,lon).elevation,b=solarPosition(end,lat,lon).elevation; for(const level of thresholds){if((a<level)===(b<level))continue;let lo=t,hi=end;for(let i=0;i<18;i++){const mid=(lo+hi)/2;if((solarPosition(mid,lat,lon).elevation<level)===(a<level))lo=mid;else hi=mid;}events.push({ms:(lo+hi)/2,level,rising:b>a});}}
 return events.sort((a,b)=>a.ms-b.ms);
}
export function destination(lat:number,lon:number,bearing:number,meters:number):[number,number]{const p=lat*rad,l=lon*rad,b=bearing*rad,d=meters/6371000;const q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(b));return [q/rad,((l+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q)))/rad+540)%360];}
