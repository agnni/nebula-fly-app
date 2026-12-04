'use client';

import { useLanguage } from './LanguageProvider';
import React, { useEffect, useState } from 'react';
import {
  MapContainer,
  Circle,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Polygon,
  ScaleControl,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import MissionPlanner, {type MissionPoint} from './MissionPlanner';
import SolarPlanner, {SmartHelp} from './SolarPlanner';
import {solarPosition,destination} from './solarMath';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Ruler,
  Pentagon,
  Eye,
  EyeOff,
  Trash2,
  Navigation,
  ExternalLink,
  Layers,
  Mountain,
  X,
} from 'lucide-react';

export type SpotItem = {
  id: string;
  pilot_id?: string;
  nombre: string;
  pais?: string;
  ciudad: string;
  municipio?: string;
  tipo_vuelo: string;
  nivel_riesgo: string;
  descripcion: string;
  latitud?: number;
  longitud?: number;
  acceso?: string;
  interferencia_rf?: string;
  mejor_horario?: string;
  updated_by_name?: string;
  updated_at?: string;
};

type ToolMode = 'explore' | 'pin' | 'distance' | 'area';
type MapStyle = 'street' | 'topo' | 'hybrid';

const droneSpotIcon = new L.DivIcon({
  className: 'custom-drone-marker',
  html: `<div style="background:#050914;border:2px solid #00FF88;border-radius:50%;width:34px;height:34px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px rgba(0,255,136,0.65);">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00FF88" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="5" cy="5" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/>
      <line x1="7.5" y1="7.5" x2="16.5" y2="16.5"/><line x1="16.5" y1="7.5" x2="7.5" y2="16.5"/>
    </svg>
  </div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

const draftPinIcon = new L.DivIcon({
  className: 'custom-draft-marker',
  html: `<div style="background:#f59e0b;border:2px solid #ffffff;border-radius:50%;width:24px;height:24px;box-shadow:0 0 12px rgba(245,158,11,0.9);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function createNumberedVertexIcon(num: number) {
  return new L.DivIcon({
    className: 'measure-vertex-marker',
    html: `<div style="background:#00FF88;color:#050914;border:2px solid #050914;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;box-shadow:0 0 8px rgba(0,255,136,0.8);">${num}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function haversineMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(Math.min(1, h)), Math.sqrt(Math.max(0, 1 - h)));
}

function polygonAreaSqMeters(pts: [number, number][]): number {
  if (pts.length < 3) return 0;
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const [lat1, lon1] = pts[i];
    const [lat2, lon2] = pts[(i + 1) % pts.length];
    total += toRad(((lon2 - lon1 + 540) % 360) - 180) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));
  }
  return Math.abs((total * R * R) / 2);
}

type GeoPoint = [number, number];
function bearing(a: GeoPoint, b: GeoPoint) {
  const r = Math.PI / 180, p = a[0]*r, q = b[0]*r, d = (b[1]-a[1])*r;
  return (Math.atan2(Math.sin(d)*Math.cos(q), Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/r+360)%360;
}
function sampleRoute(points: GeoPoint[]) {
  const lengths = points.slice(1).map((p,i)=>haversineMeters(points[i],p));
  const total = lengths.reduce((a,b)=>a+b,0);
  const step = Math.max(90, total / 49);
  const samples: {point:GeoPoint; distance:number; vertex?:number}[] = [];
  if (!points.length) return samples;
  samples.push({point:points[0],distance:0,vertex:0});
  let offset=0;
  lengths.forEach((length,i)=>{
    const a=points[i], b=points[i+1], n=Math.max(1,Math.ceil(length/step));
    const r=Math.PI/180, p=a[0]*r, l=a[1]*r, az=bearing(a,b)*r;
    for(let j=1;j<=n;j++) {
      const d=length*j/n/6371000;
      const lat=Math.asin(Math.max(-1,Math.min(1,Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(az))));
      const lon=l+Math.atan2(Math.sin(az)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(lat));
      samples.push({point:j===n?b:[lat/r,((lon/r+540)%360)-180],distance:offset+length*j/n,vertex:j===n?i+1:undefined});
    }
    offset+=length;
  });
  return samples;
}

const VIEW_KEY = 'nebula.map.view.v1';
function validCoords(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 85 && Math.abs(lng) <= 180;
}
function RecenterMap({ center, target, reset }: { center: [number, number]; target: [number, number] | null; reset: number }) {
  const map = useMap();
  const previous = React.useRef<[number, number] | null>(null);
  useEffect(() => {
    if (!previous.current) {
      previous.current = center;
      if (center[0] !== 20 || center[1] !== 0) { map.setView(center, 13); return; }
      try {
        const v = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
        if (v && validCoords(v.lat, v.lng) && Number.isFinite(v.zoom)) map.setView([v.lat, v.lng], Math.max(2, Math.min(18, v.zoom)));
      } catch { /* Storage unavailable */ }
    } else if (previous.current !== center) {
      previous.current = center;
      map.setView(center, 13);
    }
  }, [center, map]);
  useEffect(() => { if (target) map.setView(target, 13); }, [target, map]);
  useEffect(() => { if (reset) map.setView([20, 0], 2); }, [reset, map]);
  useMapEvents({ moveend() {
    const c = map.getCenter().wrap();
    try { localStorage.setItem(VIEW_KEY, JSON.stringify({lat:c.lat, lng:c.lng, zoom:map.getZoom()})); } catch { /* Storage unavailable */ }
  }});
  return null;
}

function MapInteractionHandler({
  toolMode,
  onSelectCoords,
  onAddMeasurePoint,
  onSolarPoint,
}: {
  toolMode: ToolMode;
  onSelectCoords: (lat: number, lng: number) => void;
  onSolarPoint?: (pt:[number,number])=>void;
  onAddMeasurePoint: (pt: [number, number]) => void;
}) {
  useMapEvents({
    click(e) {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if(onSolarPoint){if(validCoords(lat,lng))onSolarPoint([lat,lng]);return;}
      if (toolMode === 'pin') {
        onSelectCoords(lat, lng);
      } else if (toolMode !== 'explore') {
        onAddMeasurePoint([lat, lng]);
      }
    },
  });
  return null;
}

const missionStorageKey = 'nebula-mission-v1';

function MeasurementHelp({ pointCount, profileReady }: { pointCount: number; profileReady: boolean }) {
  const { dict } = useLanguage();
  const copy = dict.measurementHelp;
  const status = pointCount === 0 ? copy.empty
    : pointCount === 1 ? copy.one
      : pointCount === 2 ? (profileReady ? copy.linkReady : copy.linkPending)
        : copy.routeActive;

  return (
    <div className="rounded-xl border border-cyan-400/20 bg-[#091124] px-3 py-2 text-xs text-slate-200">
      <p role="status" className="leading-relaxed text-cyan-100">{status}</p>
      <details className="mt-1 text-xs">
        <summary className="w-fit max-w-full cursor-pointer rounded font-semibold text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
          {copy.title}
        </summary>
        <div className="mt-2 grid min-w-0 gap-2 sm:grid-cols-2">
          <figure className="min-w-0 rounded-lg border border-white/10 bg-[#050914] p-2.5">
            <figcaption className="font-semibold text-emerald-300">{copy.linkTitle}</figcaption>
            <svg aria-hidden="true" viewBox="0 0 168 48" className="my-1 h-11 w-full">
              <path d="M6 43 28 37 55 39 81 32 108 40 138 38 162 43" fill="none" stroke="#64748b" strokeWidth="2" />
              <path d="M14 24 Q76 2 154 17 Q89 40 14 24Z" fill="#22d3ee" fillOpacity=".18" stroke="#22d3ee" />
              <path d="M14 24 154 17" stroke="#00ff88" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx="14" cy="24" r="4" fill="#00ff88" /><circle cx="154" cy="17" r="4" fill="#00ff88" />
            </svg>
            <p className="text-slate-200">{copy.endpoints}</p>
            <p className="mt-1 leading-relaxed text-slate-400">{copy.linkDetails}</p>
          </figure>
          <figure className="min-w-0 rounded-lg border border-white/10 bg-[#050914] p-2.5">
            <figcaption className="font-semibold text-emerald-300">{copy.routeTitle}</figcaption>
            <svg aria-hidden="true" viewBox="0 0 168 48" className="my-1 h-11 w-full">
              <path d="M10 38 47 25 84 33 120 12 158 22 158 46 10 46Z" fill="#22d3ee" fillOpacity=".12" />
              <path d="M10 38 47 25 84 33 120 12 158 22" fill="none" stroke="#22d3ee" strokeWidth="2" />
              {[ [10, 38], [47, 25], [84, 33], [120, 12], [158, 22] ].map(([x, y]) =>
                <circle key={x} cx={x} cy={y} r="3" fill="#00ff88" />
              )}
            </svg>
            <p className="leading-relaxed text-slate-400">{copy.routeDetails}</p>
          </figure>
        </div>
      </details>
    </div>
  );
}

function readMission() {
  let points: MissionPoint[] = [];
  let radius = 100;
  if (typeof window === 'undefined') return { points, radius };
  try {
    const raw = localStorage.getItem(missionStorageKey);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.points) && saved.points.length <= 50 && saved.points.every((p: MissionPoint) =>
        Array.isArray(p?.pt) && p.pt.length === 2 && p.pt.every(Number.isFinite)
        && Math.abs(p.pt[0]) <= 90 && Math.abs(p.pt[1]) <= 180 && typeof p.kind === 'string' && typeof p.note === 'string')) {
        points = saved.points;
      }
      if (Number.isFinite(saved.radius) && saved.radius >= 0 && saved.radius <= 5000) radius = saved.radius;
    }
  } catch {}
  return { points, radius };
}

export default function SpotMap({
  spots,
  selectedCoords,
  pinReset,
  onSelectCoords,
  onSelectSpot,
  center,
}: {
  spots: SpotItem[];
  selectedCoords: { lat: number; lng: number } | null;
  pinReset: number;
  onSelectCoords: (lat: number, lng: number) => void;
  onSelectSpot: (spot: SpotItem) => void;
  center: [number, number];
}) {
  const { translateUi } = useLanguage();
  const [missionOpen,setMissionOpen]=useState(false);
  const [initialMission] = useState(readMission);
  const [missionPoints, setMissionPoints] = useState(initialMission.points);
  const [missionRadius, setMissionRadius] = useState(initialMission.radius);
  useEffect(() => {
    try { localStorage.setItem(missionStorageKey, JSON.stringify({ points: missionPoints, radius: missionRadius })); } catch {}
  }, [missionPoints, missionRadius]);

  const [solarOpen,setSolarOpen]=useState(false);
  const [solarPoint,setSolarPoint]=useState<[number,number]|null>(null);
  const [solarDate,setSolarDate]=useState(()=>new Date().toISOString().slice(0,10));
  const [solarOffset,setSolarOffset]=useState(()=>String(-new Date().getTimezoneOffset()/60));
  const [solarMinute,setSolarMinute]=useState(480);
  const solarTime=Date.parse(solarDate+'T00:00:00Z')-Number(solarOffset)*3600000+solarMinute*60000;
  const sun=solarOpen&&solarPoint&&solarOffset!==''&&Math.abs(Number(solarOffset))<=14&&Number.isFinite(solarTime)?solarPosition(solarTime,...solarPoint):null;
  const [toolMode, updateToolMode] = useState<ToolMode>('explore');
  const [previousPinReset, setPreviousPinReset] = useState(pinReset);
  if (previousPinReset !== pinReset) {
    setPreviousPinReset(pinReset);
    if (pinReset) updateToolMode('explore');
  }
  const [mapStyle, setMapStyle] = useState<MapStyle>('street');
  const [showSpotsLayer, setShowSpotsLayer] = useState(true);
  const [measurePts, setMeasurePts] = useState<[number, number][]>([]);
  const [elevResult, setElevResult] = useState<{key: string; values: number[]; error?: string} | null>(null);
  const [retryElev, setRetryElev] = useState(0);
  const setToolMode = (next: ToolMode) => {
    if (toolMode !== next) setElevResult(null);
    updateToolMode(next);
  };
  const samples = React.useMemo(()=>sampleRoute(measurePts),[measurePts]);
  const elevationKey = JSON.stringify([measurePts, retryElev]);
  const currentElevation = elevResult?.key === elevationKey ? elevResult : null;
  const elevations = currentElevation?.values ?? [];
  const elevError = currentElevation?.error ?? '';
  const loadingElev = toolMode === 'distance' && samples.length > 0 && !currentElevation;
  const vertexElev = samples.reduce<Record<number,number>>((acc,p,i)=>{if(p.vertex!==undefined && Number.isFinite(elevations[i])) acc[p.vertex]=elevations[i]; return acc;},{});

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{name:string; country?:string; admin1?:string; latitude:number; longitude:number}[]>([]);
  const [searchMessage, setSearchMessage] = useState('');
  const [target, setTarget] = useState<[number, number] | null>(null);
  const [reset, setReset] = useState(0);
  const searchAbort = React.useRef<AbortController | null>(null);
  useEffect(() => () => searchAbort.current?.abort(), []);
  function markCoordinates() {
    const pair = query.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
    if (!pair || !validCoords(Number(pair[1]), Number(pair[2]))) {
      setSearchMessage('Introduce latitud, longitud válidas (ej. 19.2725, -99.4614).'); return;
    }
    searchAbort.current?.abort(); setResults([]); setSearchMessage('');
    const lat = Number(pair[1]), lng = Number(pair[2]);
    setTarget([lat, lng]); onSelectCoords(lat, lng); setToolMode('pin');
  }
  async function searchMap(e: React.FormEvent) {
    e.preventDefault();
    searchAbort.current?.abort();
    setResults([]);
    const q = query.trim();
    const pair = q.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
    if (pair) {
      const lat = Number(pair[1]), lng = Number(pair[2]);
      if (!validCoords(lat, lng)) { setSearchMessage('Coordenadas fuera del rango del mapa.'); return; }
      setTarget([lat,lng]); setSearchMessage(''); return;
    }
    if (q.length < 3) { setSearchMessage('Escribe al menos tres caracteres.'); return; }
    const controller = new AbortController(); searchAbort.current = controller;
    setSearchMessage('Buscando…');
    try {
      const response = await fetch(`/api/weather?action=search&q=${encodeURIComponent(q)}`, {signal:controller.signal});
      if (!response.ok) throw new Error('search');
      const data = await response.json();
      if (controller.signal.aborted) return;
      const items = Array.isArray(data.results) ? data.results.filter((r: {latitude:number;longitude:number;name:string}) => typeof r.name === 'string' && validCoords(r.latitude,r.longitude)).slice(0,8) : [];
      setResults(items); setSearchMessage(items.length ? '' : 'No se encontraron ubicaciones.');
    } catch { if (!controller.signal.aborted) setSearchMessage('No se pudo realizar la búsqueda. Intenta nuevamente.'); }
  }

  const validSpots = spots.filter((s) => s.latitud != null && s.longitud != null);

  let totalDistance = 0;
  const cumulativeDistances: number[] = [0];
  for (let i = 1; i < measurePts.length; i++) {
    totalDistance += haversineMeters(measurePts[i - 1], measurePts[i]);
    cumulativeDistances.push(totalDistance);
  }
  const areaSqM = polygonAreaSqMeters(measurePts);

  useEffect(() => {
    if (toolMode !== 'distance' || !samples.length) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const lats = samples.map(p=>p.point[0].toFixed(6)).join(',');
        const lngs = samples.map(p=>p.point[1].toFixed(6)).join(',');
        const res = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lngs}`,{signal:controller.signal});
        if (!res.ok) throw new Error('elevation');
        const data = await res.json();
        if (!Array.isArray(data.elevation) || data.elevation.length !== samples.length || !data.elevation.every((v:unknown)=>typeof v==='number' && Number.isFinite(v))) throw new Error('elevation');
        if (!controller.signal.aborted) setElevResult({ key: elevationKey, values: data.elevation });
      } catch {
        if (!controller.signal.aborted) setElevResult({
          key: elevationKey, values: [], error: 'No se pudo obtener el perfil de elevación.',
        });
      }
    },650);
    return ()=>{clearTimeout(timer);controller.abort();};
  }, [samples, toolMode, elevationKey]);

  const removePointAt = (idxToRemove: number) => {
    setMeasurePts((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  const minElev = elevations.length ? Math.min(...elevations) : 0;
  const maxElev = elevations.length ? Math.max(...elevations) : 0;
  const elevDiff = maxElev - minElev;
  let ascent=0, descent=0, maxSlope=0;
  elevations.forEach((e,i)=>{if(i===0)return; const delta=e-elevations[i-1]; ascent+=Math.max(0,delta); descent+=Math.max(0,-delta); const d=samples[i]?.distance-samples[i-1]?.distance; if(d>=10) maxSlope=Math.max(maxSlope,Math.abs(delta/d*100));});
  const perimeter=totalDistance+(measurePts.length>=3?haversineMeters(measurePts[measurePts.length-1],measurePts[0]):0);

  return (
    <div className="space-y-3">
      <form onSubmit={searchMap} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:flex-wrap">
        <input aria-label={translateUi("Buscar ubicación")} value={query} onChange={e => {searchAbort.current?.abort(); setQuery(e.target.value); setResults([]); setSearchMessage('');}} placeholder={translateUi("Ciudad, país o latitud, longitud")} className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white" />
        <button type="submit" className="rounded-xl bg-[#00FF88] px-3 py-2 text-xs font-bold text-black">{translateUi("Buscar")}</button>
        <button type="button" onClick={() => {setTarget(null); setReset(n => n+1);}} className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white">{translateUi("Vista mundial")}</button>
        <button type="button" onClick={markCoordinates} className="rounded-xl border border-emerald-400/40 px-3 py-2 text-xs font-bold text-emerald-300">{translateUi("Marcar coordenadas")}</button>
      </form>
      {searchMessage && <p role="status" className="text-xs text-slate-300">{translateUi(searchMessage)}</p>}
      {results.length > 0 && <div className="grid gap-1 rounded-xl border border-white/15 p-2">{results.map((r,i) => <button key={i} type="button" onClick={() => {setTarget([r.latitude,r.longitude]);setResults([]);setQuery(r.name);}} className="rounded-lg p-2 text-left text-xs text-white hover:bg-white/10">{[r.name,r.admin1,r.country].filter(Boolean).join(' · ')}</button>)}</div>}
      <button type="button" aria-pressed={missionOpen} onClick={()=>{setSolarOpen(false);setMissionOpen(v=>!v);setToolMode('explore');}} className="rounded-xl border border-cyan-400/40 px-3 py-2 text-xs font-bold text-cyan-300">{missionOpen?translateUi("Cerrar misión"):translateUi("Planificar misión")}</button>
      <button type="button" aria-pressed={solarOpen} onClick={()=>{setMissionOpen(false);setSolarOpen(v=>!v);setToolMode('explore');}} className="rounded-xl border border-amber-400/40 px-3 py-2 text-xs font-bold text-amber-300">☀ {solarOpen?translateUi("Cerrar planificador solar"):translateUi("Planificador solar")}</button>
      {toolMode === 'distance' && <MeasurementHelp pointCount={measurePts.length} profileReady={elevations.length >= 2} />}
      <div className="relative flex flex-col gap-2 lg:block lg:h-[470px] w-full">
        {/* BARRA DE HERRAMIENTAS (MARCAR SPOT / DISTANCIA / ÁREA) */}
        <div className="relative lg:absolute lg:left-14 lg:top-3 lg:z-[1000] flex max-w-full lg:max-w-[calc(100%-24rem)] items-center gap-1 overflow-x-auto rounded-xl border border-white/15 bg-[#050914]/90 p-1 backdrop-blur-md">
          <button type="button" onClick={() => setToolMode('explore')} className={`shrink-0 rounded-lg px-2 py-1.5 text-[11px] font-bold ${toolMode === 'explore' ? 'bg-[#00FF88] text-black' : 'text-slate-300'}`}>{translateUi("Explorar")}</button>
          <button
            type="button"
            onClick={() => setToolMode('pin')}
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] sm:px-2.5 sm:text-xs font-extrabold transition ${
              toolMode === 'pin'
                ? 'bg-[#00FF88] text-[#050914]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Spot</span>
            <span className="hidden sm:inline">/ {translateUi("Fijar marcador")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setToolMode('distance');
              setMeasurePts([]);
            }}
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] sm:px-2.5 sm:text-xs font-extrabold transition ${
              toolMode === 'distance'
                ? 'bg-[#00FF88] text-[#050914]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>{translateUi("Distancia")}</span>
            <span className="hidden md:inline">{translateUi("& Perfil")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setToolMode('area');
              setMeasurePts([]);
            }}
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] sm:px-2.5 sm:text-xs font-extrabold transition ${
              toolMode === 'area'
                ? 'bg-[#00FF88] text-[#050914]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Pentagon className="h-3.5 w-3.5" />
            <span>{translateUi("Área")}</span>
          </button>
        </div>

        {/* SELECTOR DE CAPAS SUPERIOR DERECHA */}
        <div className="relative lg:absolute lg:right-3 lg:top-3 lg:z-[1000] flex max-w-full sm:max-w-none items-center gap-1 overflow-x-auto rounded-xl border border-white/15 bg-[#050914]/90 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setShowSpotsLayer(!showSpotsLayer)}
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] sm:text-[11px] font-bold transition ${
              showSpotsLayer ? 'bg-[#00FF88]/20 text-[#00FF88]' : 'text-slate-400'
            }`}
          >
            {showSpotsLayer ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Spots
          </button>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-white/15" />

          <Layers className="hidden sm:block ml-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
          {[
            { id: 'street', label: 'Callejero', short: 'Mapa' },
            { id: 'topo', label: 'Topográfico', short: 'Topo' },
            { id: 'hybrid', label: 'Híbrido', short: 'Híbrido' },
          ].map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setMapStyle(layer.id as MapStyle)}
              className={`shrink-0 rounded-lg px-2 py-1 text-[10px] sm:text-[11px] font-bold transition ${
                mapStyle === layer.id
                  ? 'bg-sky-400 text-[#050914]'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="sm:hidden">{layer.short}</span>
              <span className="hidden sm:inline">{layer.label}</span>
            </button>
          ))}
        </div>

        <div className="relative h-[400px] sm:h-full w-full overflow-hidden rounded-2xl border border-sky-400/20 shadow-2xl">
        {/* TELEMETRÍA FLOTANTE DE MEDICIÓN */}
        {(toolMode === 'distance' || toolMode === 'area') && (
          <div className="absolute bottom-10 sm:bottom-4 left-3 sm:left-4 z-[1000] flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border border-[#00FF88]/40 bg-[#050914]/95 px-3.5 py-2 text-xs text-white shadow-xl">
            <div className="min-w-0">
              {toolMode === 'distance' ? (
                <span className="block truncate">
                  {translateUi("📏 Distancia:")}{' '}
                  <strong className="text-[#00FF88]">
                    {totalDistance >= 1000
                      ? `${(totalDistance / 1000).toFixed(2)} km`
                      : `${Math.round(totalDistance)} m`}
                  </strong>{' '}
                  ({measurePts.length} pts)
                </span>
              ) : (
                <span className="block truncate">
                  {translateUi("📐 Área:")}{' '}
                  <strong className="text-[#00FF88]">
                    {areaSqM >= 10000
                      ? `${(areaSqM / 10000).toFixed(2)} ha`
                      : `${Math.round(areaSqM).toLocaleString()} m²`}
                  </strong>{' '}
                  ({measurePts.length} {translateUi("vértices) · Perímetro: ")}{Math.round(perimeter)} m
                </span>
              )}
              <p className="text-[10px] text-slate-400">{measurePts.length >= 50 ? translateUi("Límite: 50 puntos") : translateUi("Toca el mapa para agregar puntos")}</p>
            </div>
            {measurePts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMeasurePts([]);
                  setElevResult(null);
                }}
                title={translateUi("Borrar todos los puntos")}
                className="shrink-0 rounded-lg bg-red-950/80 p-1.5 text-red-300 hover:bg-red-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <MapContainer center={center} zoom={2} minZoom={2} className="h-full w-full">
          {mapStyle === 'street' && (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}

          {mapStyle === 'topo' && (
            <TileLayer
              attribution='© OpenTopoMap'
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
            />
          )}

          {mapStyle === 'hybrid' && (
            <>
              <TileLayer
                attribution='© Esri World Imagery'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
              <TileLayer
                attribution='© Esri Reference'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              />
              <TileLayer
                attribution='© Esri Transportation'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
              />
            </>
          )}

          <ScaleControl position="bottomright" imperial={false} />
          <RecenterMap center={center} target={target} reset={reset} />
          <MapInteractionHandler
            onSolarPoint={toolMode==='explore'?(missionOpen?(pt)=>setMissionPoints(prev=>prev.length>=50?prev:[...prev,{pt,kind:prev.length?'Ruta':'Despegue',note:''}]):solarOpen?setSolarPoint:undefined):undefined}
            toolMode={toolMode}
            onSelectCoords={onSelectCoords}
            onAddMeasurePoint={(pt) => setMeasurePts((prev) => prev.length >= 50 ? prev : [...prev, pt])}
          />

          {missionOpen&&missionPoints.map((p,i)=><Marker key={i} position={p.pt} icon={draftPinIcon}><Popup>P{i+1} · {p.kind} · {p.note}</Popup></Marker>)}
          {missionOpen&&missionPoints.length>1&&<Polyline positions={missionPoints.map(p=>p.pt)} pathOptions={{color:"#22d3ee",dashArray:"6 4"}}/>}
          {missionOpen&&missionPoints.length>0&&missionRadius>0&&<Circle center={missionPoints[0].pt} radius={missionRadius} pathOptions={{color:"#22d3ee",fillOpacity:0.08}}/>}
          {solarOpen&&solarPoint&&<Marker position={solarPoint} icon={draftPinIcon}><Popup>{translateUi("Punto de análisis solar")}</Popup></Marker>}
          {sun&&solarPoint&&<Polyline positions={[solarPoint,destination(...solarPoint,sun.azimuth,500)]} pathOptions={{color:'#fbbf24',weight:4,dashArray:'8 5'}}/>}
          {selectedCoords && (
            <Marker position={[selectedCoords.lat, selectedCoords.lng]} icon={draftPinIcon}>
              <Popup className="nebula-popup">
                <div className="text-xs font-bold text-amber-300">
                  {translateUi("📍 Nuevo Pin Seleccionado")}<br />
                  <span className="font-mono text-[11px] text-slate-300">
                    {selectedCoords.lat}, {selectedCoords.lng}
                  </span>
                </div>
              </Popup>
            </Marker>
          )}

          {measurePts.map((pt, idx) => (
            <Marker
              key={`${pt[0]}-${pt[1]}-${idx}`}
              position={pt}
              icon={createNumberedVertexIcon(idx + 1)}
            />
          ))}

          {toolMode === 'distance' && measurePts.length >= 2 && (
            <Polyline positions={measurePts} pathOptions={{ color: '#00FF88', weight: 3 }} />
          )}

          {toolMode === 'area' && measurePts.length >= 3 && (
            <Polygon
              positions={measurePts}
              pathOptions={{ color: '#00FF88', fillColor: '#00FF88', fillOpacity: 0.2, weight: 2 }}
            />
          )}

          {showSpotsLayer &&
            validSpots.map((spot) => (
              <Marker
                key={spot.id}
                position={[Number(spot.latitud), Number(spot.longitud)]}
                icon={droneSpotIcon}
                eventHandlers={{
                  click: () => onSelectSpot(spot),
                }}
              >
                <Popup className="nebula-popup" minWidth={250}>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="rounded bg-[#00FF88]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#00FF88]">
                        {spot.tipo_vuelo}
                      </span>
                      <h4 className="mt-1.5 text-sm font-black text-white">{spot.nombre}</h4>
                      <p className="text-[11px] text-slate-400">
                        {spot.municipio || spot.ciudad}, {spot.pais || 'México'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#050914] p-2 text-[10px]">
                      <div>
                        <span className="text-slate-400">{translateUi("Riesgo:")}</span>{' '}
                        <strong className="text-amber-300">{spot.nivel_riesgo}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">{translateUi("Acceso:")}</span>{' '}
                        <strong className="text-white">{spot.acceso || translateUi("Libre / Público")}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">{translateUi("Señal RF:")}</span>{' '}
                        <strong className="text-cyan-300">
                          {spot.interferencia_rf || translateUi("Limpia (Baja)")}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">{translateUi("Horario:")}</span>{' '}
                        <strong className="text-emerald-300">
                          {spot.mejor_horario || translateUi("Cualquier hora")}
                        </strong>
                      </div>
                    </div>

                    {spot.descripcion && (
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-300">
                        {spot.descripcion}
                      </p>
                    )}

                    <div className="flex gap-1.5 pt-1">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${spot.latitud},${spot.longitud}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#00FF88] px-2.5 py-1.5 text-[11px] font-extrabold text-[#050914] no-underline hover:bg-[#33ff9f]"
                      >
                        <Navigation className="h-3 w-3" /> Google Maps
                      </a>
                      <a
                        href={`https://maps.apple.com/?daddr=${spot.latitud},${spot.longitud}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white no-underline hover:bg-white/20"
                      >
                        Apple Maps <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
        </MapContainer>
        </div>
      </div>

      {missionOpen&&<MissionPlanner points={missionPoints} setPoints={setMissionPoints} radius={missionRadius} setRadius={setMissionRadius}/>}
      {solarOpen&&<SolarPlanner point={solarPoint} minute={solarMinute} setMinute={setSolarMinute} date={solarDate} setDate={setSolarDate} offset={solarOffset} setOffset={setSolarOffset}/>}
      {/* PERFIL DE ELEVACIÓN TOPOGRÁFICA INTERACTIVO CON LISTA DE PUNTOS Y BORRADO INDIVIDUAL */}
      {toolMode === 'distance' && measurePts.length >= 1 && (
        <div className="space-y-4 rounded-2xl border border-sky-400/20 bg-[#091124] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-[#00FF88]">
              <Mountain className="h-4 w-4" />
              {translateUi("Perfil de Elevación del Terreno (AMSL)")}</div>
            {elevations.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <span>
                  {translateUi("Mín: ")}<strong>{Math.round(minElev)} m</strong>
                </span>
                <span>
                  {translateUi("Máx: ")}<strong>{Math.round(maxElev)} m</strong>
                </span>
                <span className="text-amber-300">
                  {translateUi("Rango vertical: ")}<strong>{Math.round(elevDiff)} m</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMeasurePts([]);
                    setElevResult(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-950/70 px-2 py-1 text-[10px] font-bold text-red-300 hover:bg-red-900"
                >
                  <Trash2 className="h-3 w-3" /> {translateUi("Limpiar todo")}</button>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400">{translateUi("Modelo de elevación Open-Meteo · ")}{samples.length} {translateUi("muestras · separación máxima ")}{Math.round(Math.max(0,...samples.slice(1).map((p,i)=>p.distance-samples[i].distance)))} {translateUi("m · estimación, no incluye necesariamente obstáculos. Distancias sobre esfera.")}</p>
          {elevations.length>=2 && <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"><span>{translateUi("Ascenso: +")}{Math.round(ascent)} m</span><span>{translateUi("Descenso: −")}{Math.round(descent)} m</span><span>{translateUi("Pendiente máx. (tramos ≥10 m): ")}{maxSlope.toFixed(1)}%</span><span>{translateUi("Cambio neto: ")}{Math.round(elevations[elevations.length-1]-elevations[0])} m</span></div>}
          <SmartHelp label={translateUi("Interpretar el perfil topográfico")}>{translateUi("AMSL es la altitud sobre el nivel medio del mar. Ascenso y descenso suman cambios entre muestras; pendiente es cambio vertical dividido entre distancia horizontal. El modelo puede omitir obstáculos y detalles entre muestras.")}</SmartHelp>
          {elevError ? <p role="alert" className="text-xs text-amber-300">{translateUi(elevError)} <button type="button" onClick={()=>setRetryElev(n=>n+1)} className="underline">{translateUi("Reintentar")}</button></p> : loadingElev ? (
            <p className="text-xs text-slate-400">{translateUi("Calculando altitud de los puntos...")}</p>
          ) : elevations.length >= 2 ? (
            <svg viewBox="-40 -5 455 95" className="h-24 w-full overflow-visible">
              <defs>
                <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00FF88" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#00FF88" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {(() => {
                const span = Math.max(1, maxElev - minElev);
                const coordsSvg = elevations.map((el, idx) => {
                  const x = (samples[idx].distance / Math.max(1,totalDistance)) * 400;
                  const y = 60 - ((el - minElev) / span) * 45;
                  return { x, y, el };
                });
                const pointsStr = coordsSvg.map((c) => `${c.x},${c.y}`).join(' ');
                const areaPath = `M 0,68 L ${pointsStr} L 400,68 Z`;
                return (
                  <>
                    {[0,.5,1].map(t=><g key={t}><line x1="0" x2="400" y1={60-t*45} y2={60-t*45} stroke="#64748b" strokeOpacity=".35"/><text x="-4" y={63-t*45} textAnchor="end" fill="#94a3b8" fontSize="8">{Math.round(minElev+t*(maxElev-minElev))} m</text><text x={400*t} y="83" textAnchor="middle" fill="#94a3b8" fontSize="8">{(totalDistance*t/1000).toFixed(2)} km</text></g>)}
                    <path d={areaPath} fill="url(#elevGrad)" />
                    <polyline
                      fill="none"
                      stroke="#00FF88"
                      strokeWidth="2.5"
                      points={pointsStr}
                    />
                    {coordsSvg.map((c, idx) => samples[idx].vertex === undefined ? null : (
                      <g key={idx}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r="4"
                          fill="#050914"
                          stroke="#00FF88"
                          strokeWidth="2"
                        />
                        <text
                          x={c.x}
                          y={c.y - 7}
                          textAnchor="middle"
                          fill="#e2e8f0"
                          fontSize="8"
                          fontWeight="bold"
                        >
                          P{(samples[idx].vertex ?? 0) + 1}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          ) : (
            <p className="text-xs text-slate-400">
              {translateUi("Marca al menos 2 puntos en el mapa para trazar la curva de elevación.")}</p>
          )}

          {measurePts.length === 2 && elevations.length === samples.length && elevations.length >= 2 && totalDistance > 0 && <RFLink distances={samples.map(p=>p.distance)} elevations={elevations} />}
          {measurePts.length > 2 && <p className="text-xs text-slate-400">{translateUi("Para analizar un enlace RF directo, conserva únicamente dos puntos: piloto y dron.")}</p>}
          {/* TARJETAS DE PUNTOS CON OPCIÓN DE ELIMINAR PUNTO INDIVIDUAL */}
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {measurePts.map((pt, idx) => {
              const elev = vertexElev[idx];
              const prevElev = idx > 0 ? vertexElev[idx - 1] : null;
              const deltaElev =
                elev !== undefined && prevElev !== null && prevElev !== undefined
                  ? Math.round(elev - prevElev)
                  : null;
              const distFromStart = cumulativeDistances[idx] || 0;

              return (
                <div
                  key={`${pt[0]}-${pt[1]}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#050914] p-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#00FF88] text-[10px] font-black text-[#050914]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-white">
                        {elev !== undefined ? `${Math.round(elev)} m AMSL` : '...'}
                      </span>
                      {deltaElev !== null && (
                        <span
                          className={`text-[10px] font-bold ${
                            deltaElev > 0
                              ? 'text-amber-300'
                              : deltaElev < 0
                              ? 'text-cyan-300'
                              : 'text-slate-400'
                          }`}
                        >
                          ({deltaElev > 0 ? `+${deltaElev}m` : `${deltaElev}m`})
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {translateUi("Dist:")}{' '}
                      {distFromStart >= 1000
                        ? `${(distFromStart / 1000).toFixed(2)} km`
                        : `${Math.round(distFromStart)} m`}{' '}
                      · {pt[0].toFixed(4)}, {pt[1].toFixed(4)}
                      {idx>0 && haversineMeters(measurePts[idx-1],pt)>0 && ` · Az ${bearing(measurePts[idx-1],pt).toFixed(1)}°` }
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removePointAt(idx)}
                    title={`Eliminar punto P${idx + 1}`}
                    className="rounded-lg bg-white/5 p-1.5 text-slate-400 hover:bg-red-950 hover:text-red-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
function RFLink({distances,elevations}:{distances:number[];elevations:number[]}) {
  const { translateUi } = useLanguage();
  const [frequency,setFrequency]=useState('5800');
  const [custom,setCustom]=useState('5800');
  const [pilot,setPilot]=useState('2');
  const [drone,setDrone]=useState('30');
  const [curvature,setCurvature]=useState(true);
  const f=Number(frequency==='custom'?custom:frequency), a=Number(pilot), b=Number(drone), D=distances[distances.length-1];
  const valid=[f,a,b,D].every(Number.isFinite)&&f>=100&&f<=100000&&a>=0&&b>=0&&D>0&&pilot!==''&&drone!=='';
  const lambda=299792458/(f*1e6);
  const rows=valid?distances.map((d,i)=>{const t=d/D; const terrain=elevations[i]+(curvature?d*(D-d)/(2*6371000):0); const line=(elevations[0]+a)*(1-t)+(elevations[elevations.length-1]+b)*t; const radius=Math.sqrt(Math.max(0,lambda*d*(D-d)/D)); return {d,t,terrain,line,radius,clear:line-terrain};}):[];
  const worst=rows.reduce((w,r)=>r.clear<w.clear?r:w,rows[0]);
  const fresnel=rows.reduce((w,r)=>r.clear-.6*r.radius<w.clear-.6*w.radius?r:w,rows[0]);
  const minimum=rows.length?Math.max(0,...rows.filter(r=>r.t>0).map(r=>b+(.6*r.radius-r.clear)/r.t)):0;
  const impossible=rows.length>0&&rows[0].clear<0;
  const low=rows.length?Math.min(...rows.map(r=>Math.min(r.terrain,r.line-r.radius))):0;
  const high=rows.length?Math.max(...rows.map(r=>Math.max(r.terrain,r.line+r.radius))):1;
  const y=(h:number)=>125-105*(h-low)/Math.max(1,high-low);
  const points=(fn:(r:typeof rows[number])=>number)=>rows.map(r=>`${20+360*r.t},${y(fn(r))}`).join(' ');
  const inputClass='w-full rounded-lg border border-white/15 bg-[#050914] p-2 text-white';
  return <section className="space-y-3 rounded-xl border border-cyan-400/30 bg-[#050914] p-3 text-xs">
    <h3 className="font-extrabold text-cyan-300">{translateUi("RF & Flight Intelligence · enlace directo P1 → P2")}</h3>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <label>{translateUi("Frecuencia (MHz)")}<select className={inputClass} value={frequency} onChange={e=>setFrequency(e.target.value)}>{['868','915','2400','5800','custom'].map(v=><option key={v} value={v}>{v==='custom'?translateUi("Personalizada"):v}</option>)}</select></label>
      {frequency==='custom'&&<label>{translateUi("MHz personalizados")}<input className={inputClass} type="number" min="100" max="100000" value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
      <label>{translateUi("Antena piloto (m AGL)")}<input className={inputClass} type="number" min="0" step="0.1" value={pilot} onChange={e=>setPilot(e.target.value)}/></label>
      <label>{translateUi("Dron (m AGL)")}<input className={inputClass} type="number" min="0" value={drone} onChange={e=>setDrone(e.target.value)}/></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={curvature} onChange={e=>setCurvature(e.target.checked)}/> {translateUi("Curvatura terrestre (sin refracción)")}</label>
    </div>
    <SmartHelp label={translateUi("AGL, Fresnel y pérdida de señal")}>{translateUi("AGL es altura sobre el terreno local. La primera zona de Fresnel rodea el enlace directo; el despeje del 60% es un criterio orientativo de propagación. FSPL es pérdida en espacio libre, no potencia recibida. Un margen negativo indica invasión del terreno muestreado. La altura teórica no es una autorización de vuelo.")}</SmartHelp>
    {!valid?<p className="text-amber-300">{translateUi("Introduce alturas no negativas y frecuencia entre 100 y 100000 MHz.")}</p>:<>
      <p className={worst.clear<=0?'text-red-300':fresnel.clear-.6*fresnel.radius<0?'text-amber-300':'text-emerald-300'}>{worst.clear<=0?translateUi("Intersección o contacto con terreno muestreado"):fresnel.clear-.6*fresnel.radius<0?translateUi("Despeje inferior al 60% de Fresnel"):translateUi("Despeje geométrico y 60% de Fresnel en muestras")}</p>
      <svg viewBox="0 0 400 150" className="w-full max-h-64" role="img" aria-label={translateUi("Perfil de enlace RF y terreno")}><polygon points={points(r=>r.line+r.radius)+' '+rows.slice().reverse().map(r=>`${20+360*r.t},${y(r.line-r.radius)}`).join(' ')} fill="#22d3ee" opacity=".15"/><polyline points={points(r=>r.terrain)} fill="none" stroke="#00FF88" strokeWidth="2"/><polyline points={points(r=>r.line)} fill="none" stroke="#22d3ee" strokeWidth="2"/><polyline points={points(r=>r.line-.6*r.radius)} fill="none" stroke="#fbbf24" strokeDasharray="4 3"/><text x="20" y="145" fill="#94a3b8" fontSize="9">P1 · 0 km</text><text x="380" y="145" textAnchor="end" fill="#94a3b8" fontSize="9">P2 · {(D/1000).toFixed(2)} km</text></svg>
      <p className="text-slate-400">{translateUi("Verde: terreno · cian: enlace y Fresnel completo · amarillo: límite inferior del 60%.")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><span>{translateUi("Despeje mínimo: ")}{worst.clear.toFixed(1)} m</span><span>{translateUi("Margen Fresnel: ")}{(fresnel.clear-.6*fresnel.radius).toFixed(1)} {translateUi("m a ")}{(fresnel.d/1000).toFixed(2)} km</span><span>FSPL: {(20*Math.log10(4*Math.PI*D/lambda)).toFixed(1)} dB</span><span>{translateUi("Altura teórica P2: ")}{impossible?translateUi("No resoluble"):Math.ceil(minimum)+' m AGL'}</span></div>
      <p className="text-amber-300">{translateUi("Estimación exclusivamente sobre muestras del relieve. No incluye edificios, árboles, interferencias, refracción ni presupuesto real del enlace. La altura teórica no es una recomendación de vuelo ni acredita VLOS o autorización.")}</p>
    </>}
  </section>;
}
