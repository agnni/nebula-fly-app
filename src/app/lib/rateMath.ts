// Mathematical models of Betaflight rc.c; normalized stick, not measured aircraft motion.
export type Model = 'actual'|'betaflight'|'quick'|'quickRc'|'kiss'|'raceflight';
export type Params = [number,number,number];
export const models: Model[] = ['actual','betaflight','quick','quickRc','kiss','raceflight'];
export const specs: Record<Model,{name:string; labels:ParamsLabels; min:Params; max:Params; step:Params; initial:Params}> = {
 actual:{name:'Actual',labels:['Center sensitivity','Max rate','Expo'],min:[10,10,0],max:[1000,1990,1],step:[10,10,.01],initial:[70,670,.3]},
 betaflight:{name:'Betaflight',labels:['RC Rate','Super Rate','RC Expo'],min:[.01,0,0],max:[2.55,1,1],step:[.01,.01,.01],initial:[1,.7,0]},
 quick:{name:'Quick (super expo)',labels:['RC Rate','Max rate','Expo'],min:[.01,10,0],max:[2.55,1990,1],step:[.01,10,.01],initial:[1,670,.3]},
 quickRc:{name:'Quick (RC expo)',labels:['RC Rate','Max rate','Expo'],min:[.01,10,0],max:[2.55,1990,1],step:[.01,10,.01],initial:[1,670,.3]},
 kiss:{name:'KISS (BF)',labels:['RC Rate','Rate','Curve'],min:[.01,0,0],max:[2.55,1,1],step:[.01,.01,.01],initial:[1,.7,.2]},
 raceflight:{name:'RaceFlight (BF)',labels:['Rate (°/s)','Acro+ (%)','Expo (%)'],min:[10,0,0],max:[1990,100,100],step:[10,1,1],initial:[400,50,20]}
};
type ParamsLabels=[string,string,string];
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function rate(model:Model,p:Params,stick:number,limit=1998):number {
 const x=clamp(Math.abs(stick),0,1), [a,b,e]=p; let y=0;
 const cubic=x*(1-e)+x**3*e;
 switch(model){
 case 'actual': y=a*x+Math.max(0,b-a)*x*(x*(1-e)+x**5*e); break;
 case 'betaflight': y=200*(a>2?a+14.54*(a-2):a)*(x*(1-e)+x**4*e)/Math.max(.01,1-x*b); break;
 case 'kiss': y=200*a*cubic/Math.max(.01,1-x*b); break;
 case 'raceflight': y=a*x*(1+e/100*(x*x-1))*(1+x*b/100); break;
 case 'quick': case 'quickRc': {const base=200*a, factor=1-base/Math.max(base,b); y=base*(model==='quickRc'?cubic:x)/Math.max(.01,1-factor*(model==='quickRc'?x:cubic)); break;}
 }
 return Math.sign(stick)*Math.min(limit,Math.max(0,y));
}
export type Strategy = "balanced"|"center"|"maximum";
export function fit(source:Model,p:Params,target:Model,limit=1998,strategy:Strategy="balanced"){
 const s=specs[target], xs=Array.from({length:101},(_,i)=>i/100), ys=xs.map(x=>rate(source,p,x,limit));
 const quant=(v:number,i:number)=>Number(clamp(Math.round(v/s.step[i])*s.step[i],s.min[i],s.max[i]).toFixed(4));
 const loss=(q:Params)=>xs.reduce((sum,x,i)=>sum+(rate(target,q,x,limit)-ys[i])**2*(strategy==="center"?1+20*(1-x)**6:strategy==="maximum"?1+20*x**8:1),0)/xs.length;
 let best=[...s.initial] as Params, score=loss(best);
 if(source===target){best=[...p];score=0;} else {
 for(let a=0;a<=8;a++)for(let b=0;b<=8;b++)for(let e=0;e<=8;e++){
 const q=[a,b,e].map((v,i)=>quant(s.min[i]+v/8*(s.max[i]-s.min[i]),i)) as Params; const l=loss(q);if(l<score){best=q;score=l;}}
 for(const scale of [8,4,2,1]){let changed=true;for(let pass=0;changed&&pass<100;pass++){changed=false;for(let i=0;i<3;i++)for(const sign of [-1,1]){const q=[...best] as Params;q[i]=quant(q[i]+sign*scale*s.step[i],i);const l=loss(q);if(l<score-1e-9){best=q;score=l;changed=true;}}}}
 }
 return {params:best,rms:Math.sqrt(xs.reduce((sum,x,i)=>sum+(rate(target,best,x,limit)-ys[i])**2,0)/xs.length),maxError:Math.max(...xs.map((x,i)=>Math.abs(rate(target,best,x,limit)-ys[i])))};
}
