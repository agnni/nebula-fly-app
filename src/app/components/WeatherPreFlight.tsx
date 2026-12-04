'use client';

import { useLanguage } from './LanguageProvider';
import type { SpotItem } from './SpotMap';
import React, { useState, useEffect, useRef, useId } from 'react';
import {
  Sun, Sunrise, Sunset, Navigation, Search, MapPin,
  AlertTriangle, CheckCircle2, XCircle, RefreshCw
} from 'lucide-react';

interface GeoSuggestion {
  id: number | string;
  name: string;
  admin1: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number;
  isSpot?: boolean;
}

type WeatherSpot = Pick<SpotItem, 'id' | 'nombre' | 'ciudad'> & { lat?: number; lng?: number; tipo?: string };
type Location = { lat: number; lon: number; label: string };
type WeatherNumber = number | null | undefined;
type HourlyForecast = { dateTime: string; time: string; wind10m: WeatherNumber; wind80m: WeatherNumber; wind120m: WeatherNumber; gusts: WeatherNumber; precipProb: WeatherNumber };
type DailyForecast = { date: string; code: WeatherNumber; tempMin: WeatherNumber; tempMax: WeatherNumber; gustsMax: WeatherNumber; windMax: WeatherNumber; precipProb: WeatherNumber; sunrise?: string; sunset?: string; uvMax: WeatherNumber };
type WeatherCurrent = { time: string } & Partial<Record<'apparent_temperature' | 'cloud_cover' | 'dew_point_2m' | 'precipitation' | 'relative_humidity_2m' | 'surface_pressure' | 'temperature_2m' | 'visibility' | 'weather_code' | 'wind_direction_10m' | 'wind_gusts_10m' | 'wind_speed_10m', number | null>>;
type WeatherForecast = {
  requested: { lat: number; lon: number };
  current: WeatherCurrent;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  today: DailyForecast | null;
  elevationM: WeatherNumber;
  density: WeatherNumber;
  densityAltM: WeatherNumber;
  densityAltFt: WeatherNumber;
  pressureAltM: WeatherNumber;
  kpIndex: WeatherNumber;
  kpTime?: string | null;
  kpSource?: string | null;
  kpStale: boolean;
  weatherStale: boolean;
  weatherSource?: string;
  weatherComparison?: { status: string; windDelta?: number; tempDelta?: number } | null;
  timezone?: string;
  retrievedAt?: string;
};
type WeatherResult = { key: string; data?: WeatherForecast; error?: string };
type WeatherUnits = { wind: 'm/s' | 'km/h' | 'mph' | 'kt'; temp: '°C' | '°F'; alt: 'm' | 'ft' };
const noSpots: WeatherSpot[] = [];

interface WeatherPreFlightProps {
  spots?: WeatherSpot[];
  initialCoords?: { lat: number; lng: number } | null;
  initialLabel?: string;
}

const WEATHER_CODES: Record<number, { label: string; icon: string }> = {
  0: { label: 'Cielo despejado', icon: '☀️' },
  1: { label: 'Mayormente despejado', icon: '🌤️' },
  2: { label: 'Parcialmente nublado', icon: '⛅' },
  3: { label: 'Nublado', icon: '☁️' },
  45: { label: 'Niebla', icon: '🌫️' },
  48: { label: 'Niebla densa', icon: '🌫️' },
  51: { label: 'Llovizna ligera', icon: '🌦️' },
  53: { label: 'Llovizna moderada', icon: '🌦️' },
  61: { label: 'Lluvia ligera', icon: '🌧️' },
  63: { label: 'Lluvia moderada', icon: '🌧️' },
  65: { label: 'Lluvia intensa', icon: '⛈️' },
  80: { label: 'Chubascos', icon: '🌦️' },
  55: {label: 'Llovizna intensa', icon: '🌧️'},
  56: {label: 'Llovizna helada ligera', icon: '🌧️'},
  57: {label: 'Llovizna helada intensa', icon: '🌧️'},
  66: {label: 'Lluvia helada ligera', icon: '🌧️'},
  67: {label: 'Lluvia helada intensa', icon: '🌧️'},
  71: {label: 'Nieve ligera', icon: '❄️'},
  73: {label: 'Nieve moderada', icon: '❄️'},
  75: {label: 'Nieve intensa', icon: '❄️'},
  77: {label: 'Granos de nieve', icon: '❄️'},
  81: {label: 'Chubascos moderados', icon: '🌧️'},
  82: {label: 'Chubascos violentos', icon: '🌧️'},
  85: {label: 'Chubascos de nieve', icon: '❄️'},
  86: {label: 'Chubascos de nieve intensos', icon: '❄️'},
  96: {label: 'Tormenta con granizo', icon: '⛈️'},
  99: {label: 'Tormenta con granizo intenso', icon: '⛈️'},
  95: { label: 'Tormenta eléctrica', icon: '⛈️' },
};

const aircraftPresets = {
  general: {label:'General',wind:5,gust:5,rain:10},
  whoop: {label:'Tiny Whoop',wind:2,gust:3,rain:0},
  cinewhoop: {label:'Cinewhoop',wind:3,gust:4,rain:5},
  freestyle: {label:'Freestyle FPV',wind:5,gust:5,rain:10},
  longrange: {label:'Long Range FPV',wind:4,gust:5,rain:5},
};
type AircraftProfile = {preset:keyof typeof aircraftPresets;wind:number;gust:number;rain:number};
const defaultAircraft:AircraftProfile={preset:'general',wind:5,gust:5,rain:10};
function validAircraft(value: unknown): value is AircraftProfile {
  if (!value || typeof value !== 'object') return false;
  const { preset, wind, gust, rain } = value as Partial<AircraftProfile>;
  return typeof preset === 'string' && Object.hasOwn(aircraftPresets, preset)
    && typeof wind === 'number' && wind >= 0.5 && wind <= 8.5
    && typeof gust === 'number' && gust >= 0.5 && gust <= 11
    && typeof rain === 'number' && rain >= 0 && rain <= 10;
}
function readPreference(key: string): unknown {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function readUnits(): WeatherUnits {
  const saved = readPreference('nebula-weather-units');
  if (saved && typeof saved === 'object') {
    const { wind, temp, alt } = saved as Partial<WeatherUnits>;
    if ((wind === 'm/s' || wind === 'km/h' || wind === 'mph' || wind === 'kt')
      && (temp === '°C' || temp === '°F') && (alt === 'm' || alt === 'ft')) return { wind, temp, alt };
  }
  return { wind: 'm/s', temp: '°C', alt: 'm' };
}
function validLocation(value: unknown): value is Location {
  if (!value || typeof value !== 'object') return false;
  const { lat, lon, label } = value as Partial<Location>;
  return typeof lat === 'number' && Number.isFinite(lat) && Math.abs(lat) <= 90
    && typeof lon === 'number' && Number.isFinite(lon) && Math.abs(lon) <= 180 && typeof label === 'string';
}
function preferredLocation(target: Location | null): Location | null {
  if (validLocation(target)) return target;
  const saved = readPreference('nebula-weather-location-v2');
  return validLocation(saved) ? saved : null;
}
function getWindColor(ms: WeatherNumber, limit=5, danger=8.5) {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return 'text-slate-400';
  if (ms < limit) return 'text-[#00ff88]';
  if (ms < danger) return 'text-amber-400';
  return 'text-rose-400';
}

function getWindCardinal(deg: number) {
  if (!Number.isFinite(deg)) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return dirs[Math.round(deg / 45) % 8];
}

// Compact disclosure with native buttons: Tab, Enter, Space and Escape.
function CompactPicker({label,value,options,onChange}:{label:string;value:string;options:{value:string;label:string}[];onChange:(value:string)=>void}) {
  const { translateUi } = useLanguage();
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const id=useId();
  useEffect(()=>{
    if(!open)return;
    const outside=(e:PointerEvent)=>{if(e.target instanceof Node && !root.current?.contains(e.target))setOpen(false);};
    document.addEventListener('pointerdown',outside);
    return ()=>document.removeEventListener('pointerdown',outside);
  },[open]);
  return <div ref={root} className="relative inline-flex flex-wrap items-center gap-2 max-w-full text-xs" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false);trigger.current?.focus();}}}>
    <span id={id+'-label'}>{label}</span>
    <button ref={trigger} type="button" disabled={!options.length} aria-expanded={open} aria-controls={id} aria-labelledby={id+'-label '+id+'-value'} className="flex items-center gap-2 rounded-lg border border-white/20 bg-[#050811] px-3 py-2 min-h-[40px] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300" onClick={()=>setOpen(v=>!v)}><span id={id+'-value'}>{options.find(o=>o.value===value)?.label||translateUi("Sin datos")}</span><span aria-hidden="true">{open?'▴':'▾'}</span></button>
    {open&&<div id={id} role="group" aria-labelledby={id+'-label'} className="absolute top-full left-0 z-30 mt-1 w-max max-w-full min-w-[150px] max-h-60 overflow-y-auto rounded-lg border border-slate-600 bg-[#111d2c] p-1 shadow-xl">{options.map(o=><button key={o.value} type="button" aria-pressed={o.value===value} onClick={()=>{onChange(o.value);setOpen(false);trigger.current?.focus();}} className={'flex w-full items-center justify-between gap-3 rounded px-3 py-2 min-h-[40px] text-left text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 '+(o.value===value?'bg-[#103b30] text-[#00ff88]':'text-slate-200 hover:bg-white/10')}><span>{o.label}</span>{o.value===value&&<span aria-hidden="true">✓</span>}</button>)}</div>}
  </div>;
}

export default function WeatherPreFlight({
  spots = noSpots,
  initialCoords = null,
  initialLabel = '',
}: WeatherPreFlightProps) {
  const { translateUi, lang } = useLanguage();
  const locale = lang === "en" ? "en-US" : "es-MX";
  const target = initialCoords ? {
    lat: initialCoords.lat, lon: initialCoords.lng,
    label: initialLabel || [initialCoords.lat, initialCoords.lng].join(', '),
  } : null;
  const targetKey = target ? JSON.stringify(target) : '';
  const [previousTarget, setPreviousTarget] = useState(targetKey);
  const [coords, setCoords] = useState<Location | null>(() => preferredLocation(target));
  if (previousTarget !== targetKey) {
    setPreviousTarget(targetKey);
    setCoords(preferredLocation(target));
  }
  const [gpsError, setGpsError] = useState('');
  const locationVersion = useRef(0);
  useEffect(() => { locationVersion.current++; }, [targetKey]);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchingGeo, setSearchingGeo] = useState(false);
  const [geoUnavailable, setGeoUnavailable] = useState(false);

  const [units,setUnits] = useState<WeatherUnits>(readUnits);
  const [aircraft,setAircraft] = useState<AircraftProfile>(() => {
    const saved = readPreference('nebula-weather-aircraft-v1');
    return validAircraft(saved) ? saved : defaultAircraft;
  });
  const updateAircraft=(next:AircraftProfile)=>{if(!validAircraft(next))return;setAircraft(next);try{localStorage.setItem('nebula-weather-aircraft-v1',JSON.stringify(next));}catch{}};
  const [forecastDay,setForecastDay] = useState('');
  const [result, setResult] = useState<WeatherResult | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const lat = coords?.lat, lon = coords?.lon;
  const requestKey = coords ? [lat, lon, refreshCount].join(':') : '';
  const weather = result?.key === requestKey ? result.data ?? null : null;
  const errorMsg = result?.key === requestKey ? result.error : undefined;
  const loading = Boolean(requestKey && result?.key !== requestKey);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (coords) try { localStorage.setItem('nebula-weather-location-v2', JSON.stringify(coords)); } catch {}
  }, [coords]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return;

    const matchingSpots: GeoSuggestion[] = (spots || [])
      .filter(
        s =>
          s?.lat &&
          s?.lng &&
          (s.nombre?.toLowerCase().includes(q) || s.ciudad?.toLowerCase().includes(q))
      )
      .slice(0, 3)
      .map(s => ({
        id: `spot-${s.id}`,
        name: `📍 Spot: ${s.nombre}`,
        admin1: s.ciudad || 'Spot Nebula Fly',
        country: s.tipo || 'FPV',
        latitude: Number(s.lat),
        longitude: Number(s.lng),
        elevation: 0,
        isSpot: true,
      }));

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingGeo(true);
      try {
        const res = await fetch(`/api/weather?action=search&q=${encodeURIComponent(searchQuery)}`, {signal:controller.signal});
        if (!res.ok) throw new Error('Geocoding unavailable');
        const data = await res.json();
        if (controller.signal.aborted) return;
        setGeoUnavailable(false);
        setSuggestions([...matchingSpots, ...(data.results || [])]);
        setShowDropdown(true);
      } catch {
        if (controller.signal.aborted) return;
        setGeoUnavailable(true);
        setSuggestions(matchingSpots);
        if (matchingSpots.length > 0) setShowDropdown(true);
      } finally {
        if (!controller.signal.aborted) setSearchingGeo(false);
      }
    }, 280);

    return () => {clearTimeout(timer);controller.abort();};
  }, [searchQuery, spots]);

  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    const controller = new AbortController();
    const fetchWeather = async () => {
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`, { signal: controller.signal });
        const data: WeatherForecast | { error?: string } = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok || !('current' in data)) {
          setResult({ key: requestKey, error: 'error' in data && data.error ? data.error : 'No se pudieron cargar los datos del clima.' });
        } else {
          setResult({ key: requestKey, data });
        }
      } catch {
        if (!controller.signal.aborted) setResult({ key: requestKey, error: 'Error de conexión con el servidor de telemetría.' });
      }
    };
    void fetchWeather();
    return () => controller.abort();
  }, [lat, lon, requestKey]);

  const handleUseMyLocation = () => {
    setGpsError('');
    const version=++locationVersion.current;
    if (!navigator.geolocation) {setGpsError(translateUi("GPS no disponible. Busca una ciudad."));return;}
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if(version!==locationVersion.current)return;
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          label: `Ubicación GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        });
        setSearchQuery('');
      },
      () => {if(version===locationVersion.current)setGpsError(translateUi("No se pudo obtener tu ubicación. Busca una ciudad o revisa los permisos."));},
      {timeout:12000,maximumAge:60000,enableHighAccuracy:false}
    );
  };

  const handleSelectCity = (item: GeoSuggestion) => {
    locationVersion.current++;setGpsError('');
    const fullName = [item.name, item.admin1, item.country].filter(Boolean).join(', ');
    setCoords({ lat: item.latitude, lon: item.longitude, label: fullName });
    setSearchQuery('');
    setShowDropdown(false);
  };

  const active = !!coords && weather?.requested?.lat === coords.lat && weather?.requested?.lon === coords.lon;
  const cur = active ? weather?.current : null;
  const n = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) ? v : NaN;
  const fmt = (v: unknown, digits=1) => Number.isFinite(n(v)) ? n(v).toFixed(digits) : '—';
  const windSpeed=n(cur?.wind_speed_10m), gusts=n(cur?.wind_gusts_10m), precip=n(cur?.precipitation), temp=n(cur?.temperature_2m), dewPoint=n(cur?.dew_point_2m);
  const visibilityKm=fmt(n(cur?.visibility)/1000), dewSpread=temp-dewPoint, kpIndex=n(weather?.kpIndex), densityAltFt=n(weather?.densityAltFt);
  const w = (v:unknown) => fmt(n(v)*(({'m/s':1,'km/h':3.6,'mph':2.236936,'kt':1.943844} as Record<string,number>)[units.wind]||1));
  const temperature = (v:unknown) => fmt(units.temp==='°F'?n(v)*1.8+32:n(v));
  const altitude = (v:unknown) => fmt(n(v)*(units.alt==='ft'?1/0.3048:1),0);
  const days:string[] = active && Array.isArray(weather?.daily) ? weather.daily.map(d=>d.date) : [];
  const selectedDay = days.includes(forecastDay) ? forecastDay : days[0];
  const hours = active && Array.isArray(weather?.hourly) ? weather.hourly.filter(h=>h.dateTime?.slice(0,10)===selectedDay) : [];
  const relativeDensity = n(weather?.density)/1.225*100;
  const densityDifference = n(weather?.densityAltM)-n(weather?.elevationM);
  const series = [{key:'wind10m',label:'10 m',color:'#00ff88'},{key:'wind80m',label:'80 m',color:'#38bdf8'},{key:'wind120m',label:'120 m',color:'#a78bfa'},{key:'gusts',label:'Ráfagas',color:'#fbbf24'}] as const;
  const ymax=Math.max(10,...hours.flatMap(h=>series.map(a=>n(h[a.key])).filter(Number.isFinite)));
  const comparisonWarning = weather?.weatherComparison?.status !== 'consistent';
  const favorable=hours.filter(h=>{const day=weather?.daily?.find(d=>d.date===h.dateTime?.slice(0,10));return !weather?.weatherStale && !comparisonWarning && h.dateTime>=(cur?.time||'~') && day?.sunrise && day?.sunset && h.dateTime>=day.sunrise && h.dateTime<day.sunset && [h.wind10m,h.wind80m,h.wind120m,h.gusts,h.precipProb].every(v=>Number.isFinite(n(v))) && Math.max(n(h.wind10m),n(h.wind80m),n(h.wind120m))<aircraft.wind && n(h.gusts)<aircraft.gust && n(h.precipProb)<=aircraft.rain;});
  const checks = {wind:windSpeed<aircraft.wind && gusts<aircraft.gust, visibility:n(cur?.visibility)>=5000, precip:precip===0, battery:temp>=10 && temp<=38, fog:dewSpread>2.5, densityAlt:densityAltFt<8000, solar:kpIndex<5 && !weather?.kpStale};
  const incomplete = Boolean(weather?.weatherStale || weather?.kpStale || comparisonWarning) || ![windSpeed,gusts,precip,temp,dewPoint,n(cur?.visibility),kpIndex,densityAltFt,n(cur?.weather_code)].every(Number.isFinite);
  const isDanger=precip>0.2 || gusts>=11 || windSpeed>=8.5 || [95,96,99,56,57,66,67].includes(n(cur?.weather_code));
  const hasWarning=!isDanger && (incomplete || Object.values(checks).some(v=>!v));

  return (
    <div className="space-y-5 animate-hud-enter">
      <section className="bg-[#090f1d] border border-white/10 rounded-2xl p-4 space-y-3">
        <h3 className="font-bold text-[#00ff88]">{translateUi("Perfil meteorológico de aeronave")}</h3>
        <CompactPicker label={translateUi("Perfil de aeronave")} value={aircraft.preset} options={Object.entries(aircraftPresets).map(([value,a])=>({value,label:a.label}))} onChange={value=>{const preset=value as AircraftProfile['preset'];const a=aircraftPresets[preset];if(a)updateAircraft({preset,wind:a.wind,gust:a.gust,rain:a.rain});}}/>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{([{key:'wind',label:'Viento máximo (m/s)',min:.5,max:8.5,step:.5},{key:'gust',label:'Ráfagas máximas (m/s)',min:.5,max:11,step:.5},{key:'rain',label:'Probabilidad de lluvia (%)',min:0,max:10,step:1}] as const).map(f=><label key={f.key} className="text-xs text-slate-300">{translateUi(f.label)}: <strong>{aircraft[f.key]}</strong><input className="block w-full accent-[#00ff88]" type="range" min={f.min} max={f.max} step={f.step} value={aircraft[f.key]} onChange={e=>updateAircraft({...aircraft,[f.key]:Number(e.target.value)})}/></label>)}</div>
        <button type="button" className="text-xs text-cyan-300 underline" onClick={()=>{const a=aircraftPresets[aircraft.preset];updateAircraft({preset:aircraft.preset,wind:a.wind,gust:a.gust,rain:a.rain});}}>{translateUi("Restablecer perfil")}</button>
        <p className="text-xs text-slate-400">{translateUi("Preferencias orientativas, no especificaciones certificadas. Los avisos críticos generales no se desactivan. Guardado en este navegador, compartido entre cuentas del dispositivo.")}</p>
        <details className="rounded-lg border border-white/10 p-3 text-xs text-slate-300">
          <summary className="cursor-pointer font-semibold text-cyan-300">{translateUi("¿Cómo funciona esta herramienta?")}</summary>
          <div className="mt-3 space-y-2 leading-relaxed">
            <p>{translateUi("Personaliza los criterios meteorológicos según tu aeronave y experiencia. Cambiar el perfil modifica los umbrales de evaluación, no el pronóstico.")}</p>
            <p><strong>{translateUi("Viento máximo:")}</strong> {translateUi("umbral de viento sostenido. Las horas candidatas consideran el viento a 10, 80 y 120 m sobre el suelo.")}</p>
            <p><strong>{translateUi("Ráfagas máximas:")}</strong> {translateUi("umbral para incrementos temporales de la velocidad del viento.")}</p>
            <p><strong>{translateUi("Probabilidad de lluvia:")}</strong> {translateUi("máximo aceptado para las horas candidatas; 0% no garantiza ausencia de lluvia.")}</p>
            <p><strong>General:</strong> {translateUi("referencia inicial. ")}<strong>Tiny Whoop:</strong> {translateUi("aeronaves pequeñas y ligeras. ")}<strong>Cinewhoop:</strong> {translateUi("vuelos de captura audiovisual. ")}<strong>Freestyle FPV:</strong> {translateUi("vuelo acrobático. ")}<strong>Long Range FPV:</strong> {translateUi("planificación de recorridos con especial atención al viento de regreso y la autonomía.")}</p>
            <p>{translateUi("Los valores son orientativos y editables, no límites certificados. Las alertas críticas generales siguen activas. Comprueba el entorno, el manual de tu equipo y la normativa aplicable.")}</p>
          </div>
        </details>
      </section>
      {/* BUSCADOR CON SUGERENCIAS EN AZUL OSCURO + VERDE NEÓN */}
      <div className="bg-[#090f1d]/95 border border-[#00ff88]/20 rounded-2xl p-4 shadow-xl">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1" ref={dropdownRef}>
            <div className="flex items-center bg-[#050811] border border-white/10 focus-within:border-[#00ff88]/70 rounded-xl px-3.5 py-2.5 transition-all">
              <Search className="w-4 h-4 text-[#00ff88] mr-2.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                onChange={(e) => {
                  setGeoUnavailable(false);
                  setSearchingGeo(false);
                  if (e.target.value.trim().length < 2) setSuggestions([]);
                  setSearchQuery(e.target.value);
                }}
                placeholder={translateUi("Buscar ciudad, spot o municipio (ej. Valle de Bravo, Ajusco, Guadalajara)...")}
                className="bg-transparent text-sm text-white placeholder-slate-500 w-full focus:outline-none"
              />
              {searchingGeo && <RefreshCw className="w-4 h-4 text-[#00ff88] animate-spin ml-2" />}
            </div>

            {showDropdown && suggestions.length > 0 && (
              <div className="absolute z-50 left-0 right-0 mt-1.5 bg-[#091122] border border-[#00ff88]/35 rounded-xl shadow-2xl overflow-hidden">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCity(item)}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#00ff88]/15 transition-colors flex items-center justify-between border-b border-white/5 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{item.name}</p>
                      <p className="text-xs text-slate-400">
                        {[item.admin1, item.country].filter(Boolean).join(' • ')}
                      </p>
                    </div>
                    {!item.isSpot && (
                      <span className="text-[11px] font-mono text-[#00ff88] bg-[#00ff88]/10 px-2 py-0.5 rounded border border-[#00ff88]/25">
                        {item.elevation} {translateUi("m s. n. m.")}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleUseMyLocation}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00ff88] hover:bg-[#00e67a] text-[#050811] font-extrabold text-xs uppercase tracking-wider transition-all active:scale-95 shadow-[0_0_15px_rgba(0,255,136,0.3)]"
            >
              <Navigation className="w-3.5 h-3.5" />
              {translateUi("Usar GPS")}</button>
            <button
              disabled={!coords || loading}
              onClick={() => setRefreshCount(count => count + 1)}
              className="p-2.5 rounded-xl bg-[#050811] hover:bg-[#00ff88]/10 border border-white/10 hover:border-[#00ff88]/40 text-slate-300 hover:text-[#00ff88] transition-all"
              title={translateUi("Actualizar telemetría")}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#00ff88]' : ''}`} />
            </button>
          </div>
        </div>

        {geoUnavailable && searchQuery.trim().length >= 2 && (
          <p role="status" className="mt-2 text-xs text-amber-200">
            {translateUi("No se pudo consultar el buscador de ciudades. Vuelve a intentar o elige un spot local.")}</p>
        )}
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <MapPin className="w-3.5 h-3.5 text-[#00ff88]" />
          <span className="font-semibold text-slate-200">{coords?.label.replace(/^Ubicación GPS (?=\(-?\d)/, `${translateUi("Ubicación GPS")} `) || translateUi("Selecciona una ubicación")}</span>
          <span className="font-mono text-slate-500">
            {coords && `(${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)})`}
          </span>
        </div>
      </div>

      {gpsError && <p role="status" className="text-amber-300 text-sm">{translateUi(gpsError)}</p>}
      {!coords && <p className="p-5 text-slate-300">{translateUi("Busca una ciudad o usa GPS para consultar el clima de tu zona. La última ubicación se guarda únicamente en este navegador.")}</p>}
      {coords && <button className="text-xs text-slate-400 underline" onClick={()=>{locationVersion.current++;setCoords(null);setResult(null);try{localStorage.removeItem('nebula-weather-location-v2');}catch{}}}>{translateUi("Olvidar ubicación guardada")}</button>}
      {/* ESTADO DE CARGA O ERROR */}
      {loading && !weather ? (
        <div className="p-12 text-center text-slate-300 bg-[#090f1d]/90 rounded-2xl border border-[#00ff88]/20">
          <RefreshCw className="w-6 h-6 animate-spin text-[#00ff88] mx-auto mb-2" />
          {translateUi("Consultando modelos meteorológicos y actividad geomagnética...")}</div>
      ) : errorMsg && !weather ? (
        <div className="p-8 text-center bg-[#090f1d]/90 rounded-2xl border border-rose-500/40 text-rose-300 space-y-3">
          <p className="font-semibold">{translateUi(errorMsg ?? "")}</p>
          <button
            disabled={!coords || loading}
              onClick={() => setRefreshCount(count => count + 1)}
            className="px-4 py-2 rounded-xl bg-[#00ff88] text-[#050811] font-bold text-xs uppercase"
          >
            {translateUi("Reintentar conexión")}</button>
        </div>
      ) : active && weather && (
        <>
          {/* BANNER ESTADO DEL LANZAMIENTO */}
          <div
            className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
              isDanger
                ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                : hasWarning
                ? 'bg-[#0b1628] border-amber-400/40 text-amber-200'
                : 'bg-[#071a1c] border-[#00ff88]/45 text-[#00ff88]'
            }`}
          >
            <div className="flex items-center gap-3">
              {isDanger ? (
                <XCircle className="w-7 h-7 text-rose-400 shrink-0" />
              ) : hasWarning ? (
                <AlertTriangle className="w-7 h-7 text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-7 h-7 text-[#00ff88] shrink-0" />
              )}
              <div>
                <p className="text-[11px] uppercase tracking-widest opacity-80 font-bold text-slate-300">
                  {translateUi("Evaluación orientativa · no autoriza vuelo")}</p>
                <p className="text-xl font-black tracking-tight text-white">
                  {isDanger ? translateUi("NO VOLAR — CONDICIONES CRÍTICAS") : hasWarning ? (incomplete ? translateUi("DATOS INCOMPLETOS — VERIFICAR") : translateUi("ATENCIÓN — REVISAR ALERTAS")) : translateUi("SIN ALERTAS EN LOS UMBRALES DE REFERENCIA")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              {[
                { label: 'Viento', ok: checks.wind },
                { label: 'Visibilidad', ok: checks.visibility },
                { label: 'Lluvia', ok: checks.precip },
                { label: 'Batería', ok: checks.battery },
                { label: 'Niebla/Lente', ok: checks.fog },
                { label: 'Altitud de densidad', ok: checks.densityAlt },
                { label: 'Geomagnetismo', ok: checks.solar },
              ].map((pill) => (
                <span
                  key={pill.label}
                  className={`px-2.5 py-1 rounded-full border ${
                    pill.ok
                      ? 'bg-[#00ff88]/10 border-[#00ff88]/35 text-[#00ff88]'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  }`}
                >
                  {pill.ok ? '✓' : '⚠'} {translateUi(pill.label)}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-[#090f1d] rounded-xl p-4 text-xs text-slate-300 space-y-2">
            <p>{weather.weatherSource || 'Open-Meteo'} · {weather.weatherStale ? translateUi("DATOS ANTERIORES — verificar") : translateUi("Datos del modelo")} {translateUi("· hora local: ")}{cur?.time || '—'} ({weather.timezone || '—'}). Kp {weather.kpSource || translateUi("sin fuente")}: {weather.kpTime || translateUi("no disponible")} {weather.kpStale ? translateUi("(registro anterior)") : ''}{translateUi(". Consulta: ")}{weather.retrievedAt ? new Date(weather.retrievedAt).toLocaleString(locale,{timeZone:weather.timezone || 'UTC'}) : '—'}.</p>
            <p className="text-xs text-slate-300">{translateUi("Contraste de condiciones actuales (mismo proveedor; no valida el pronóstico horario): ")}{weather.weatherComparison?.status==='consistent'?translateUi("Sin discrepancias según umbrales orientativos"):weather.weatherComparison?.status==='disagreement'?translateUi("Discrepancia: revisar viento y temperatura"):weather.weatherComparison?.status==='fallback'?translateUi("Modelo GFS de respaldo; contraste no disponible"):translateUi("Contraste no disponible")}. {Number.isFinite(weather.weatherComparison?.windDelta)?`Diferencia de viento: ${w(weather.weatherComparison?.windDelta)} ${units.wind}. `:''}{Number.isFinite(weather.weatherComparison?.tempDelta)?`Diferencia térmica: ${fmt(n(weather.weatherComparison?.tempDelta)*(units.temp==='°F'?1.8:1))} ${units.temp}.`:''}</p>
            <p>{translateUi("Umbrales orientativos del perfil y alertas generales, no límites certificados de aeronave. Comprueba el entorno real y el manual de tu equipo.")}</p>
            <details><summary className="text-cyan-300 cursor-pointer">{translateUi("Ayuda: presión, densidad y altitud")}</summary><p>{translateUi("AMSL es altitud sobre el nivel medio del mar; AGL es altura sobre el terreno. La presión de superficie corresponde a la elevación del modelo. La densidad se estima con presión, temperatura y humedad; la altitud de densidad es su equivalente en atmósfera estándar, no altura de vuelo. Aire menos denso puede reducir el margen de empuje.")}</p><p>{translateUi("Densidad: ")}{fmt(weather.density,3)} {translateUi("kg/m³ · Altitud de presión: ")}{fmt(weather.pressureAltM,0)} m.</p></details>
            <details><summary className="text-cyan-300 cursor-pointer">{translateUi("Ayuda: viento, visibilidad y lluvia")}</summary><p>{translateUi("La dirección indica de dónde sopla el viento. Las ráfagas son máximos breves; los niveles AGL son estimaciones del modelo y no representan turbulencia local. La probabilidad de lluvia no es intensidad ni porcentaje de tiempo. La visibilidad modelada no garantiza contacto visual con el dron.")}</p></details>
            <details><summary className="text-cyan-300 cursor-pointer">{translateUi("Ayuda: punto de rocío, baterías y Kp")}</summary><p>{translateUi("Resta el punto de rocío a la temperatura del aire: una diferencia pequeña indica proximidad a saturación, no certeza de condensación. La temperatura ambiente no equivale a temperatura de batería. Kp mide actividad geomagnética planetaria, no precisión GNSS local.")}</p></details>
            <p><a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · <a className="underline" href="https://www.swpc.noaa.gov/" target="_blank" rel="noreferrer">NOAA SWPC</a> · <a className="underline" href="https://kp.gfz.de/en/" target="_blank" rel="noreferrer">GFZ Potsdam</a></p>
          </div>
          {/* GRID PRINCIPAL */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* TELEMETRÍA ATMOSFÉRICA */}
            <div className="lg:col-span-2 bg-[#090f1d]/95 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{WEATHER_CODES[n(cur?.weather_code)]?.icon || '—'}</span>
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#00ff88] text-[#050811]">
                      {translateUi("Clima Actual")}</span>
                    <h3 className="text-base font-bold text-white mt-1">
                      {translateUi(WEATHER_CODES[n(cur?.weather_code)]?.label || "Condición no disponible")}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-black text-[#00ff88]">{temperature(temp)}{units.temp}</span>
                  <p className="text-xs text-slate-400">{translateUi("Sensación ")}{temperature(cur?.apparent_temperature)}{units.temp}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Velocidad del viento")}</span>
                  <span className={`font-mono font-bold ${getWindColor(windSpeed,aircraft.wind)}`}>
                    {w(windSpeed)} {units.wind} {translateUi(getWindCardinal(n(cur?.wind_direction_10m)))} ({cur?.wind_direction_10m}°)
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Ráfagas de viento")}</span>
                  <span className={`font-mono font-bold ${getWindColor(gusts,aircraft.gust,11)}`}>{w(gusts)} {units.wind}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Visibilidad")}</span>
                  <span className="font-mono font-semibold text-[#00ff88]">{visibilityKm} km</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Precipitación")}</span>
                  <span className="font-mono font-semibold text-slate-200">{fmt(precip)} mm</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Punto de rocío")}</span>
                  <span className={`font-mono font-semibold ${dewSpread <= 2.5 ? 'text-rose-400' : 'text-slate-200'}`}>
                    {temperature(dewPoint)}{units.temp} {dewSpread <= 2.5 ? translateUi("(Riesgo lente)") : ''}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Humedad / Nubosidad")}</span>
                  <span className="font-mono text-slate-200">{cur?.relative_humidity_2m}% / {cur?.cloud_cover}%</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Presión de superficie")}</span>
                  <span className="font-mono text-slate-200">{cur?.surface_pressure} hPa</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">{translateUi("Riesgo de batería LiPo")}</span>
                  <span className={`font-semibold ${checks.battery ? 'text-[#00ff88]' : 'text-amber-400'}`}>
                    {!Number.isFinite(temp) ? translateUi("Sin datos") : temp < 10 ? translateUi("Revisar límites en frío") : temp > 38 ? translateUi("Revisar límites térmicos") : translateUi("Sin alerta orientativa")}
                  </span>
                </div>
              </div>
            </div>

            {/* GNSS / ALTITUD DE DENSIDAD / VENTANA SOLAR */}
            <div className="space-y-4">
              <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-4">
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#00ff88] text-[#050811]">
                  {translateUi("GNSS / Propulsión")}</span>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{translateUi("Elevación Terreno")}</span>
                    <span className="font-mono text-white font-semibold">{altitude(weather.elevationM)} {units.alt} AMSL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{translateUi("Altitud de densidad")}</span>
                    <span className={`font-mono font-bold ${!Number.isFinite(densityAltFt) || densityAltFt >= 8000 ? 'text-amber-400' : 'text-[#00ff88]'}`}>
                      {altitude(weather.densityAltM)} {units.alt}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2"><span className="text-slate-400">{translateUi("Densidad relativa ISA (nivel del mar)")}</span><span>{fmt(relativeDensity)}%</span></div>
                  <div className="flex justify-between gap-2"><span className="text-slate-400">{translateUi("Altitud de densidad menos terreno")}</span><span>{altitude(densityDifference)} {units.alt}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-slate-400">{translateUi("Exceso de ráfaga sobre viento")}</span><span>{w(gusts-windSpeed)} {units.wind}</span></div>
                  <p className="text-slate-400">{translateUi("La densidad relativa no equivale a una pérdida proporcional de empuje o autonomía.")}</p>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{translateUi("Actividad geomagnética Kp")}</span>
                    <span className={`font-mono font-bold ${!Number.isFinite(kpIndex) || weather.kpStale ? 'text-amber-400' : kpIndex >= 5 ? 'text-rose-400' : 'text-[#00ff88]'}`}>
                      Kp {fmt(kpIndex)} · {weather.kpStale ? translateUi("Anterior") : Number.isFinite(kpIndex) ? (kpIndex >= 5 ? translateUi("Elevado") : translateUi("Bajo 5")) : translateUi("No disponible")}
                    </span>
                  </div>
                </div>
              </div>

              {weather.today && (
                <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-4">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#00ff88] text-[#050811]">
                    {translateUi("Ventana de Vuelo Solar")}</span>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="bg-[#050811] p-2.5 rounded-xl border border-white/5">
                      <Sunrise className="w-4 h-4 text-[#00ff88] mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400 uppercase">{translateUi("Amanecer")}</p>
                      <p className="text-xs font-mono font-bold text-white">{weather.today.sunrise?.slice(11, 16)}</p>
                    </div>
                    <div className="bg-[#050811] p-2.5 rounded-xl border border-white/5">
                      <Sunset className="w-4 h-4 text-sky-400 mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400 uppercase">{translateUi("Atardecer")}</p>
                      <p className="text-xs font-mono font-bold text-white">{weather.today.sunset?.slice(11, 16)}</p>
                    </div>
                    <div className="bg-[#050811] p-2.5 rounded-xl border border-white/5">
                      <Sun className="w-4 h-4 text-[#00ff88] mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400 uppercase">{translateUi("UV Máx")}</p>
                      <p className="text-xs font-mono font-bold text-[#00ff88]">{weather.today.uvMax}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#090f1d] border border-white/10 rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap gap-3 items-center text-xs"><strong>{translateUi("Unidades")}</strong>{(['wind','temp','alt'] as const).map(k=><select key={k} aria-label={k} className="bg-[#050811] text-white border border-white/20 rounded p-2" value={units[k]} onChange={e=>{const u={...units,[k]:e.target.value};setUnits(u);try{localStorage.setItem('nebula-weather-units',JSON.stringify(u));}catch{}}}>{(k==='wind'?['m/s','km/h','mph','kt']:k==='temp'?['°C','°F']:['m','ft']).map(v=><option key={v}>{v}</option>)}</select>)}</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%, 280px),1fr))",gap:16,alignItems:"center",minWidth:0}}><div style={{display:"flex",alignItems:"center",justifyContent:"center",flexWrap:"wrap",gap:12,minWidth:0}}><svg viewBox="0 0 120 120" width="120" height="120" style={{display:"block",width:"clamp(120px, 12vw, 160px)",height:"auto",maxWidth:"100%",flexShrink:0}} role="img" aria-label={translateUi("Dirección de procedencia del viento")}><circle cx="60" cy="60" r="40" fill="none" stroke="#64748b"/><g fill="#cbd5e1" fontSize="10" textAnchor="middle"><text x="60" y="12">N</text><text x="110" y="64">E</text><text x="60" y="116">S</text><text x="10" y="64">{translateUi("O")}</text></g>{Number.isFinite(n(cur?.wind_direction_10m))&&<g transform={`rotate(${cur?.wind_direction_10m} 60 60)`}><path d="M60 22 L70 65 L60 57 L50 65 Z" fill="#00ff88"/></g>}</svg><div style={{minWidth:0,fontSize:13}}><p className="text-xs text-slate-400">{translateUi("Condiciones actuales · procedencia")}</p><strong>{translateUi("Viento desde ")}{translateUi(getWindCardinal(n(cur?.wind_direction_10m)))}{Number.isFinite(n(cur?.wind_direction_10m)) ? ` (${Math.round(n(cur?.wind_direction_10m))}°)` : ""}</strong><p>{w(windSpeed)} {units.wind} {translateUi("· Ráfagas ")}{w(gusts)} {units.wind}</p></div></div>
            <div style={{minWidth:0,width:"100%",maxWidth:600,margin:"0 auto"}}><div className="mb-2"><CompactPicker label={translateUi("Fecha del pronóstico")} value={selectedDay||''} options={days.map(d=>({value:d,label:new Intl.DateTimeFormat(locale,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'))}))} onChange={setForecastDay}/></div><h3 className="font-bold">{translateUi("Evolución del viento · ")}{units.wind}</h3><svg viewBox="0 0 340 160" width="340" height="160" style={{display:"block",width:"100%",height:"auto",maxHeight:220}} role="img" aria-label={translateUi("Pronóstico de viento por altura")}>{[0,.5,1].map(f=><g key={f}><line x1="35" x2="330" y1={130-f*110} y2={130-f*110} stroke="#334155"/><text x="2" y={134-f*110} fontSize="9" fill="#cbd5e1">{w(ymax*f)}</text></g>)}{series.map(a=><g key={a.key}>{hours.map((h,i)=>i>0&&Number.isFinite(n(h[a.key]))&&Number.isFinite(n(hours[i-1][a.key]))?<line key={i} x1={35+(i-1)*295/Math.max(1,hours.length-1)} x2={35+i*295/Math.max(1,hours.length-1)} y1={130-n(hours[i-1][a.key])/ymax*110} y2={130-n(h[a.key])/ymax*110} stroke={a.color} strokeWidth="2"/>:null)}</g>)}{hours.map((h,i)=>i%3===0?<text key={i} x={35+i*295/Math.max(1,hours.length-1)} y="150" fill="#cbd5e1" fontSize="9">{h.time}</text>:null)}</svg><div className="flex flex-wrap gap-3 text-xs">{series.map(a=><span key={a.key} style={{color:a.color}}>{translateUi(a.label)}</span>)}</div></div></div>
            <h3 className="font-bold">{translateUi("Horas meteorológicas candidatas")}</h3><p className="text-xs text-slate-300">{favorable.length?favorable.map(h=>h.time).join(' · '):translateUi("Sin horas que cumplan los criterios o datos insuficientes.")} {translateUi("Horas locales de inicio, no autorización de vuelo. Criterios: luz solar, viento a 10/80/120 m inferior a ")}{w(aircraft.wind)} {units.wind}{translateUi(", ráfagas inferiores a ")}{w(aircraft.gust)} {units.wind}{translateUi(", lluvia ≤")}{aircraft.rain}{translateUi("%. Verifica el resto de riesgos y el entorno.")}</p>
          </div>
          {/* WIND AT ALTITUDE FORECAST */}
          <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-3 sm:p-5 overflow-x-auto">
            <div className="flex flex-wrap gap-2 items-center justify-between mb-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded bg-[#00ff88] text-[#050811]">
                {translateUi("Viento por altura (AGL)")}</span>
              <span className="text-[11px] text-slate-400">{translateUi("Velocidades en ")}{units.wind} {translateUi("• Alturas sobre el suelo")}</span>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase">
                  <th className="py-2 px-2 sticky left-0 bg-[#090f1d] z-10">{translateUi("Hora")}</th>
                  <th className="py-2 px-2">10m</th>
                  <th className="py-2 px-2">80m</th>
                  <th className="py-2 px-2">120m</th>
                  <th className="py-2 px-2">{translateUi("Ráfagas")}</th>
                  <th className="py-2 px-2">{translateUi("Lluvia %")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {hours.map(h => (
                  <tr key={h.dateTime} className="hover:bg-[#00ff88]/[0.04]">
                    <td className="py-2 px-2 text-slate-200 font-semibold sticky left-0 bg-[#090f1d] z-10">{h.time}</td>
                    <td className={`py-2 px-1 sm:px-2 font-bold ${getWindColor(h.wind10m,aircraft.wind)}`}>{w(h.wind10m)}</td>
                    <td className={`py-2 px-1 sm:px-2 font-bold ${getWindColor(h.wind80m,aircraft.wind)}`}>{w(h.wind80m)}</td>
                    <td className={`py-2 px-1 sm:px-2 font-bold ${getWindColor(h.wind120m,aircraft.wind)}`}>{w(h.wind120m)}</td>
                    <td className={`py-2 px-1 sm:px-2 font-bold ${getWindColor(h.gusts,aircraft.gust,11)}`}>{w(h.gusts)}</td>
                    <td className="py-2 px-2 text-slate-300">{fmt(h.precipProb,0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PRONÓSTICO DE 5 DÍAS */}
          <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-3 sm:p-5 overflow-x-auto">
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded bg-[#00ff88] text-[#050811]">
              {translateUi("Pronóstico de 5 Días")}</span>
            <table className="w-full text-left border-collapse text-xs mt-3">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase">
                  <th className="py-2 px-2 sticky left-0 bg-[#090f1d] z-10">{translateUi("Día")}</th>
                  <th className="py-2 px-2">{translateUi("Condición")}</th>
                  <th className="py-2 px-2">{translateUi("Temp Min / Máx")}</th>
                  <th className="py-2 px-2">{translateUi("Viento Máx")}</th>
                  <th className="py-2 px-2">{translateUi("Ráfagas")}</th>
                  <th className="py-2 px-2">{translateUi("Lluvia %")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {weather.daily?.map(d => {
                  const info = WEATHER_CODES[n(d.code)] || { label: 'Sin clasificar', icon: '—' };
                  const dayLabel = new Date(d.date + 'T12:00:00').toLocaleDateString(locale, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  });
                  return (
                    <tr key={d.date} className="hover:bg-[#00ff88]/[0.04]">
                      <td className="py-2.5 px-2 font-semibold text-white capitalize sticky left-0 bg-[#090f1d] z-10 whitespace-nowrap">{dayLabel}</td>
                      <td className="py-2.5 px-2 text-slate-300">{info.icon} {translateUi(info.label)}</td>
                      <td className="py-2.5 px-2 font-mono text-slate-200">
                        {temperature(d.tempMin)}° / {temperature(d.tempMax)}{units.temp}
                      </td>
                      <td className={`py-2.5 px-2 font-mono font-bold ${getWindColor(d.windMax,aircraft.wind)}`}>
                        {w(d.windMax)} {units.wind}
                      </td>
                      <td className={`py-2.5 px-2 font-mono font-bold ${getWindColor(d.gustsMax,aircraft.gust,11)}`}>
                        {w(d.gustsMax)} {units.wind}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-300">{fmt(d.precipProb,0)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
