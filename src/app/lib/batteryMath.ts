export const positive = (v: number) => Number.isFinite(v) && v > 0;
export const pack = (s:number,p:number,v:number,mah:number,a:number,g:number) => ({voltage:s*v, capacity:p*mah, wh:s*v*p*mah/1000, amps:p*a, grams:s*p*g});
export const endurance = (mah:number,a:number,reserve:number) => mah/1000*(1-reserve/100)/a*60;
export const balance = (v:number[]) => ({min:Math.min(...v),max:Math.max(...v),delta:(Math.max(...v)-Math.min(...v))*1000});
export const charge = (mah:number,c:number,s:number,max:number) => ({amps:mah/1000*c,watts:mah/1000*c*s*max});
export const sag = (a:number,mohm:number) => ({volts:a*mohm/1000,watts:a*a*mohm/1000});
