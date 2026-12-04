'use client';
import { useLanguage } from './LanguageProvider';
import React,{useState,useEffect,useRef} from 'react';
import {SmartHelp} from './SolarPlanner';
export type MissionPoint={pt:[number,number];kind:string;note:string};

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readGeoJson(raw: string, add: (lon: number, lat: number, kind?: string, note?: string) => void) {
  const parsed: unknown = JSON.parse(raw);
  if (!isObject(parsed)) throw Error('Se requieren entre 1 y 50 puntos compatibles.');
  const features: unknown[] = parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)
    ? parsed.features
    : parsed.type === 'FeatureCollection' ? [] : parsed.type === 'Feature' ? [parsed] : [{ geometry: parsed }];
  const points = features.filter(f => isObject(f) && isObject(f.geometry) && f.geometry.type === 'Point');
  const addCoordinate = (value: unknown, kind?: string, note?: string) => {
    if (!Array.isArray(value) || typeof value[0] !== 'number' || typeof value[1] !== 'number') {
      throw Error('Coordenadas inválidas.');
    }
    add(value[0], value[1], kind, note);
  };
  if (points.length) {
    for (const point of points) {
      if (!isObject(point) || !isObject(point.geometry)) continue;
      const properties = isObject(point.properties) ? point.properties : {};
      addCoordinate(point.geometry.coordinates, typeof properties.kind === 'string' ? properties.kind : undefined, String(properties.note ?? ''));
    }
    return;
  }
  for (const feature of features) {
    if (!isObject(feature) || !isObject(feature.geometry) || feature.geometry.type !== 'LineString') continue;
    if (!Array.isArray(feature.geometry.coordinates)) throw Error('Coordenadas inválidas.');
    for (const coordinate of feature.geometry.coordinates) addCoordinate(coordinate);
  }
}

const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]||c));
export default function MissionPlanner({points,setPoints,radius,setRadius}:{points:MissionPoint[];setPoints:(p:MissionPoint[])=>void;radius:number;setRadius:(r:number)=>void}){
  const { translateUi, formatUi } = useLanguage();
 const [forecastResult,setForecastResult]=useState<{key:string; message:string; pending:boolean} | null>(null); const localDate=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const today=localDate(new Date());const end=new Date();end.setDate(end.getDate()+15);const maxDate=localDate(end);
 const [date,setDate]=useState(today);const [radiusText,setRadiusText]=useState(String(radius));const [notice,setNotice]=useState('');const request=useRef(0);
 const [previousRadius,setPreviousRadius]=useState(radius);
 if(previousRadius!==radius){setPreviousRadius(radius);setRadiusText(String(radius));}
 const forecastKey=[points[0]?.pt.join(',') ?? '',date].join(':');
 const currentForecast=forecastResult?.key===forecastKey ? forecastResult : null;
 const weather=currentForecast?.message ?? '';
 const busy=currentForecast?.pending ?? false;
 useEffect(() => () => { request.current++; }, [forecastKey]);
 const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>=today&&date<=maxDate;
 const distance=(a:MissionPoint,b:MissionPoint)=>{const rad=Math.PI/180;const h=Math.sin((b.pt[0]-a.pt[0])*rad/2)**2+Math.cos(a.pt[0]*rad)*Math.cos(b.pt[0]*rad)*Math.sin((b.pt[1]-a.pt[1])*rad/2)**2;return 12742000*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));};
 const total=points.reduce((n,p,i)=>n+(i?distance(points[i-1],p):0),0);const far=points.length?Math.max(...points.map(p=>distance(points[0],p))):0;
 const move=(i:number,j:number)=>{const next=[...points];[next[i],next[j]]=[next[j],next[i]];setPoints(next);};
 const importFile=async(file:File)=>{try{if(file.size>1000000)throw Error('Archivo superior a 1 MB.');const raw=await file.text();const next:MissionPoint[]=[];const add=(lon:number,lat:number,kind='Ruta',note='')=>{if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Coordenadas inválidas.');next.push({pt:[lat,lon],kind:['Despegue','Ruta','Interés','Aterrizaje'].includes(kind)?kind:'Ruta',note:note.slice(0,200)});};if(file.name.toLowerCase().endsWith('.geojson')||file.name.toLowerCase().endsWith('.json')){readGeoJson(raw,add);}else{const xml=new DOMParser().parseFromString(raw,'application/xml');if(xml.getElementsByTagName('parsererror').length)throw Error('XML inválido.');const nodes=(n:string)=>Array.from(xml.getElementsByTagNameNS('*',n));if(file.name.toLowerCase().endsWith('.kml')){const ps=nodes('Point');const lines=ps.length?ps:nodes('LineString');lines.forEach(el=>{const parent=el.parentElement;const name=parent?.getElementsByTagNameNS('*','name')[0]?.textContent||'Ruta';const note=parent?.getElementsByTagNameNS('*','description')[0]?.textContent||'';(el.getElementsByTagNameNS('*','coordinates')[0]?.textContent||'').trim().split(/\s+/).filter(Boolean).forEach(c=>{const [lon,lat]=c.split(',').map(Number);add(lon,lat,name,note);});});}else{const ps=nodes('wpt');(ps.length?ps:nodes('rtept').length?nodes('rtept'):nodes('trkpt')).forEach(el=>add(Number(el.getAttribute('lon')??NaN),Number(el.getAttribute('lat')??NaN),el.getElementsByTagNameNS('*','name')[0]?.textContent||'Ruta',el.getElementsByTagNameNS('*','desc')[0]?.textContent||''));}}if(!next.length||next.length>50)throw Error('Se requieren entre 1 y 50 puntos compatibles.');if(points.length&&!window.confirm(translateUi("¿Reemplazar la misión actual?")))return;setPoints(next);setNotice(formatUi('{0} puntos importados.', next.length));}catch(e){setNotice(e instanceof Error?e.message:translateUi("No se pudo importar."));}};

 const download=(format:string)=>{const coords=points.map(p=>[p.pt[1],p.pt[0]]);const features=points.map(p=>({type:'Feature',geometry:{type:'Point',coordinates:[p.pt[1],p.pt[0]]},properties:{kind:p.kind,note:p.note}}));const line=coords.length>1?{type:'Feature',geometry:{type:'LineString',coordinates:coords},properties:{kind:'route'}}:null;const body=format==='geojson'?JSON.stringify({type:'FeatureCollection',features:line?[...features,line]:features},null,2):format==='kml'?`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${points.map(p=>`<Placemark><name>${esc(p.kind)}</name><description>${esc(p.note)}</description><Point><coordinates>${p.pt[1]},${p.pt[0]}</coordinates></Point></Placemark>`).join('')}${line?`<Placemark><LineString><coordinates>${coords.map(c=>c.join(',')).join(' ')}</coordinates></LineString></Placemark>`:''}</Document></kml>`:`<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Nebula Fly" xmlns="http://www.topografix.com/GPX/1/1">${points.map(p=>`<wpt lat="${p.pt[0]}" lon="${p.pt[1]}"><name>${esc(p.kind)}</name><desc>${esc(p.note)}</desc></wpt>`).join('')}${line?`<rte>${points.map(p=>`<rtept lat="${p.pt[0]}" lon="${p.pt[1]}"/>`).join('')}</rte>`:''}</gpx>`;const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`nebula-mission.${format}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const forecast = async () => {
   if (!points.length || !validDate) return;
   const token = ++request.current;
   setForecastResult({ key: forecastKey, message: '', pending: true });
   const [lat, lon] = points[0].pt;
   let message: string;
   try {
     const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,wind_speed_10m_max,wind_gusts_10m_max,precipitation_probability_max&timezone=auto&start_date=${date}&end_date=${date}`);
     if (!r.ok) throw Error(formatUi('Servicio meteorológico: HTTP {0}', r.status));
     const d = (await r.json()).daily;
     const vals = [d.temperature_2m_max[0], d.wind_speed_10m_max[0], d.wind_gusts_10m_max[0], d.precipitation_probability_max[0]];
     if (!vals.every(Number.isFinite)) throw Error();
     message = formatUi('{0} · {1}, {2}: máxima {3} °C, viento máximo {4} km/h, rachas {5} km/h, probabilidad máxima de precipitación {6}%.', date, lat.toFixed(4), lon.toFixed(4), ...vals);
   } catch (error) {
     message = error instanceof Error && error.message ? error.message : translateUi('Pronóstico no disponible para esta fecha.');
   }
   if (token === request.current) setForecastResult({ key: forecastKey, pending: false, message });
 };
 return <section className="space-y-3 rounded-xl border border-cyan-400/30 bg-[#091124] p-4 text-xs text-slate-200"><h3 className="font-bold text-cyan-300">{translateUi("Planificador de misión · Envolvente de vuelo")}</h3><p>{translateUi("Toca el mapa en modo Explorar para agregar puntos (máximo 50).")}</p>{points.map((p,i)=><div key={i} className="grid gap-2 rounded-lg border border-white/10 p-2 sm:grid-cols-3"><select className="bg-[#050914] p-2" value={p.kind} onChange={e=>setPoints(points.map((q,j)=>j===i?{...q,kind:e.target.value}:q))}>{['Despegue','Ruta','Interés','Aterrizaje'].map(k=><option key={k} value={k}>{translateUi(k)}</option>)}</select><input className="bg-[#050914] p-2" placeholder={translateUi("Nota")} maxLength={200} value={p.note} onChange={e=>setPoints(points.map((q,j)=>j===i?{...q,note:e.target.value}:q))}/><button onClick={()=>setPoints(points.filter((_,j)=>i!==j))}>P{i+1} {translateUi("· Eliminar")}</button><div className="flex gap-3"><button disabled={i===0} onClick={()=>move(i,i-1)}>{translateUi("↑ Subir")}</button><button disabled={i===points.length-1} onClick={()=>move(i,i+1)}>{translateUi("↓ Bajar")}</button></div></div>)}<p>{translateUi("Ruta: ")}{(total/1000).toFixed(2)} {translateUi("km · Máxima distancia desde P1: ")}{(far/1000).toFixed(2)} km</p><label>{translateUi("Importar misión (GeoJSON, KML, GPX)")}<input type="file" accept=".geojson,.json,.kml,.gpx" className="block max-w-full" onChange={e=>{const f=e.target.files?.[0];if(f)void importFile(f);e.target.value='';}}/></label>{notice&&<p role="status">{translateUi(notice)}</p>}<label>{translateUi("Radio orientativo desde P1 (m)")}<input className="block bg-[#050914] p-2" type="text" inputMode="numeric" value={radiusText} onChange={e=>{const v=e.target.value;if(/^\d{0,5}$/.test(v)){setRadiusText(v);if(v!==''&&Number(v)<=5000)setRadius(Number(v));}}} onBlur={()=>{const n=Math.min(5000,Number(radiusText)||0);setRadius(n);setRadiusText(String(n));}}/></label><div className="flex flex-wrap gap-2">{['geojson','kml','gpx'].map(f=><button disabled={!points.length} className="rounded border border-cyan-400/40 p-2 disabled:opacity-40" key={f} onClick={()=>download(f)}>{f.toUpperCase()}</button>)}<button onClick={()=>{setPoints([]);setForecastResult(null);}}>{translateUi("Limpiar misión")}</button></div><label>{translateUi("Fecha del pronóstico diario")}<input type="date" className="block bg-[#050914] p-2" min={today} max={maxDate} value={date} onChange={e=>setDate(e.target.value)}/></label><button disabled={busy||!points.length||!validDate} className="rounded border border-cyan-400/40 p-2 disabled:opacity-40" onClick={forecast}>{busy?translateUi("Consultando…"):translateUi("Consultar clima en P1")}</button>{weather&&<p>{weather}</p>}<SmartHelp label={translateUi("Alcance y exportación")}>{translateUi("Radio y ruta son referencias de planificación, no autorizaciones ni instrucciones de vuelo autónomo. El pronóstico es diario, a 10 m para viento, y no representa toda la ruta. Los archivos contienen puntos y ruta horizontal, no alturas ni comandos. La misión se guarda en este navegador, compartida entre cuentas del mismo dispositivo. Las importaciones admiten puntos o líneas; no polígonos ni altitudes. El calendario usa la fecha local del dispositivo.")}</SmartHelp></section>;
}
