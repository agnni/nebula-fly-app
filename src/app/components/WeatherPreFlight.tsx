'use client';

import React, { useState, useEffect, useRef } from 'react';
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

interface WeatherPreFlightProps {
  spots?: any[];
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
  95: { label: 'Tormenta eléctrica', icon: '⛈️' },
};

function getWindColor(ms: number) {
  if (ms < 5) return 'text-[#00ff88]';
  if (ms < 8.5) return 'text-amber-400';
  return 'text-rose-400';
}

function getWindCardinal(deg: number) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return dirs[Math.round(deg / 45) % 8];
}

export default function WeatherPreFlight({
  spots = [],
  initialCoords = null,
  initialLabel = 'Ocoyoacac, Estado de México',
}: WeatherPreFlightProps) {
  const [coords, setCoords] = useState({
    lat: initialCoords?.lat ?? 19.2671,
    lon: initialCoords?.lng ?? -99.4544,
    label: initialLabel || 'Ocoyoacac, Estado de México',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchingGeo, setSearchingGeo] = useState(false);

  const [weather, setWeather] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialCoords?.lat && initialCoords?.lng) {
      setCoords({
        lat: initialCoords.lat,
        lon: initialCoords.lng,
        label: initialLabel || `${initialCoords.lat.toFixed(4)}, ${initialCoords.lng.toFixed(4)}`,
      });
    }
  }, [initialCoords?.lat, initialCoords?.lng, initialLabel]);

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
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }

    const matchingSpots: GeoSuggestion[] = (spots || [])
      .filter(
        (s: any) =>
          s?.lat &&
          s?.lng &&
          (s.nombre?.toLowerCase().includes(q) || s.ciudad?.toLowerCase().includes(q))
      )
      .slice(0, 3)
      .map((s: any) => ({
        id: `spot-${s.id}`,
        name: `📍 Spot: ${s.nombre}`,
        admin1: s.ciudad || 'Spot Nebula Fly',
        country: s.tipo || 'FPV',
        latitude: Number(s.lat),
        longitude: Number(s.lng),
        elevation: 0,
        isSpot: true,
      }));

    const timer = setTimeout(async () => {
      setSearchingGeo(true);
      try {
        const res = await fetch(`/api/weather?action=search&q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        setSuggestions([...matchingSpots, ...(data.results || [])]);
        setShowDropdown(true);
      } catch {
        setSuggestions(matchingSpots);
        if (matchingSpots.length > 0) setShowDropdown(true);
      } finally {
        setSearchingGeo(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery, spots]);

  const fetchWeather = async (lat: number, lon: number) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
      const data = await res.json();
      if (!res.ok || data.error) {
        setErrorMsg(data.error || 'No se pudieron cargar los datos del clima.');
      } else {
        setWeather(data);
      }
    } catch {
      setErrorMsg('Error de conexión con el servidor de telemetría.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(coords.lat, coords.lon);
  }, [coords.lat, coords.lon]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          label: `Ubicación GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        });
        setSearchQuery('');
      },
      () => alert('Activa el permiso de ubicación en tu navegador.')
    );
  };

  const handleSelectCity = (item: GeoSuggestion) => {
    const fullName = [item.name, item.admin1, item.country].filter(Boolean).join(', ');
    setCoords({ lat: item.latitude, lon: item.longitude, label: fullName });
    setSearchQuery(fullName);
    setShowDropdown(false);
  };

  const cur = weather?.current;
  const windSpeed = cur?.wind_speed_10m ?? 0;
  const gusts = cur?.wind_gusts_10m ?? 0;
  const precip = cur?.precipitation ?? 0;
  const temp = cur?.temperature_2m ?? 20;
  const dewPoint = cur?.dew_point_2m ?? 10;
  const visibilityKm = ((cur?.visibility ?? 10000) / 1000).toFixed(1);
  const dewSpread = temp - dewPoint;
  const kpIndex = weather?.kpIndex ?? 2;
  const densityAltFt = weather?.densityAltFt ?? 0;

  const checks = {
    wind: windSpeed < 6 && gusts < 9,
    visibility: (cur?.visibility ?? 10000) >= 5000,
    precip: precip === 0,
    battery: temp >= 10 && temp <= 38,
    fog: dewSpread > 2.5,
    densityAlt: densityAltFt < 8000,
    solar: kpIndex < 5,
  };

  const isDanger = precip > 0.2 || gusts >= 11 || windSpeed >= 8.5;
  const hasWarning = !isDanger && Object.values(checks).some((v) => !v);

  return (
    <div className="space-y-5 animate-hud-enter">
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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar ciudad, spot o municipio (ej. Valle de Bravo, Ajusco, Guadalajara)..."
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
                        {item.elevation}m AMSL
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
              Usar GPS
            </button>
            <button
              onClick={() => fetchWeather(coords.lat, coords.lon)}
              className="p-2.5 rounded-xl bg-[#050811] hover:bg-[#00ff88]/10 border border-white/10 hover:border-[#00ff88]/40 text-slate-300 hover:text-[#00ff88] transition-all"
              title="Actualizar telemetría"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#00ff88]' : ''}`} />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <MapPin className="w-3.5 h-3.5 text-[#00ff88]" />
          <span className="font-semibold text-slate-200">{coords.label}</span>
          <span className="font-mono text-slate-500">
            ({coords.lat.toFixed(4)}, {coords.lon.toFixed(4)})
          </span>
        </div>
      </div>

      {/* ESTADO DE CARGA O ERROR */}
      {loading && !weather ? (
        <div className="p-12 text-center text-slate-300 bg-[#090f1d]/90 rounded-2xl border border-[#00ff88]/20">
          <RefreshCw className="w-6 h-6 animate-spin text-[#00ff88] mx-auto mb-2" />
          Sincronizando sensores meteorológicos y actividad solar...
        </div>
      ) : errorMsg && !weather ? (
        <div className="p-8 text-center bg-[#090f1d]/90 rounded-2xl border border-rose-500/40 text-rose-300 space-y-3">
          <p className="font-semibold">{errorMsg}</p>
          <button
            onClick={() => fetchWeather(coords.lat, coords.lon)}
            className="px-4 py-2 rounded-xl bg-[#00ff88] text-[#050811] font-bold text-xs uppercase"
          >
            Reintentar conexión
          </button>
        </div>
      ) : weather && (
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
                  Estado del Lanzamiento Pre-Vuelo
                </p>
                <p className="text-xl font-black tracking-tight text-white">
                  {isDanger ? 'NO VOLAR — CONDICIONES CRÍTICAS' : hasWarning ? 'ATENCIÓN — REVISAR ALERTAS' : 'ÓPTIMO PARA DESPEGUE'}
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
                { label: 'Density Alt', ok: checks.densityAlt },
                { label: 'GPS/Solar', ok: checks.solar },
              ].map((pill) => (
                <span
                  key={pill.label}
                  className={`px-2.5 py-1 rounded-full border ${
                    pill.ok
                      ? 'bg-[#00ff88]/10 border-[#00ff88]/35 text-[#00ff88]'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  }`}
                >
                  {pill.ok ? '✓' : '⚠'} {pill.label}
                </span>
              ))}
            </div>
          </div>

          {/* GRID PRINCIPAL */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* TELEMETRÍA ATMOSFÉRICA */}
            <div className="lg:col-span-2 bg-[#090f1d]/95 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{WEATHER_CODES[cur?.weather_code]?.icon || '🌤️'}</span>
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#00ff88] text-[#050811]">
                      Clima Actual
                    </span>
                    <h3 className="text-base font-bold text-white mt-1">
                      {WEATHER_CODES[cur?.weather_code]?.label || 'Condición estable'}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-black text-[#00ff88]">{temp.toFixed(1)}°C</span>
                  <p className="text-xs text-slate-400">Sensación {cur?.apparent_temperature?.toFixed(1)}°C</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Velocidad del viento</span>
                  <span className={`font-mono font-bold ${getWindColor(windSpeed)}`}>
                    {windSpeed.toFixed(1)} m/s {getWindCardinal(cur?.wind_direction_10m ?? 0)} ({cur?.wind_direction_10m}°)
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Ráfagas de viento</span>
                  <span className={`font-mono font-bold ${getWindColor(gusts)}`}>{gusts.toFixed(1)} m/s</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Visibilidad</span>
                  <span className="font-mono font-semibold text-[#00ff88]">{visibilityKm} km</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Precipitación</span>
                  <span className="font-mono font-semibold text-slate-200">{precip} mm</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Punto de rocío</span>
                  <span className={`font-mono font-semibold ${dewSpread <= 2.5 ? 'text-rose-400' : 'text-slate-200'}`}>
                    {dewPoint.toFixed(1)}°C {dewSpread <= 2.5 ? '(Riesgo lente)' : ''}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Humedad / Nubosidad</span>
                  <span className="font-mono text-slate-200">{cur?.relative_humidity_2m}% / {cur?.cloud_cover}%</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Presión barométrica</span>
                  <span className="font-mono text-slate-200">{cur?.surface_pressure} hPa</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-slate-400">Riesgo de batería LiPo</span>
                  <span className={`font-semibold ${checks.battery ? 'text-[#00ff88]' : 'text-amber-400'}`}>
                    {temp < 10 ? 'Precalentar LiPo' : temp > 38 ? 'Riesgo térmico' : 'Rango normal'}
                  </span>
                </div>
              </div>
            </div>

            {/* GNSS / ALTITUD DE DENSIDAD / VENTANA SOLAR */}
            <div className="space-y-4">
              <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-4">
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#00ff88] text-[#050811]">
                  GNSS / Propulsión
                </span>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Elevación Terreno</span>
                    <span className="font-mono text-white font-semibold">{weather.elevationM} m AMSL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Density Altitude</span>
                    <span className={`font-mono font-bold ${densityAltFt > 8000 ? 'text-amber-400' : 'text-[#00ff88]'}`}>
                      {densityAltFt} ft ({weather.densityAltM} m)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Índice Kp Solar (GPS)</span>
                    <span className={`font-mono font-bold ${kpIndex >= 5 ? 'text-rose-400' : 'text-[#00ff88]'}`}>
                      Kp {kpIndex.toFixed(1)} — {kpIndex >= 5 ? 'Alerta Solar' : 'GPS Estable'}
                    </span>
                  </div>
                </div>
              </div>

              {weather.today && (
                <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-4">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#00ff88] text-[#050811]">
                    Ventana de Vuelo Solar
                  </span>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="bg-[#050811] p-2.5 rounded-xl border border-white/5">
                      <Sunrise className="w-4 h-4 text-[#00ff88] mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400 uppercase">Amanecer</p>
                      <p className="text-xs font-mono font-bold text-white">{weather.today.sunrise?.slice(11, 16)}</p>
                    </div>
                    <div className="bg-[#050811] p-2.5 rounded-xl border border-white/5">
                      <Sunset className="w-4 h-4 text-sky-400 mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400 uppercase">Atardecer</p>
                      <p className="text-xs font-mono font-bold text-white">{weather.today.sunset?.slice(11, 16)}</p>
                    </div>
                    <div className="bg-[#050811] p-2.5 rounded-xl border border-white/5">
                      <Sun className="w-4 h-4 text-[#00ff88] mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400 uppercase">UV Máx</p>
                      <p className="text-xs font-mono font-bold text-[#00ff88]">{weather.today.uvMax}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* WIND AT ALTITUDE FORECAST */}
          <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-5 overflow-x-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded bg-[#00ff88] text-[#050811]">
                Wind at Altitude Forecast (AGL)
              </span>
              <span className="text-[11px] text-slate-400">Velocidades en m/s • Alturas sobre el suelo</span>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase">
                  <th className="py-2 px-2 sticky left-0 bg-[#090f1d] z-10">Hora</th>
                  <th className="py-2 px-2">10m</th>
                  <th className="py-2 px-2">80m</th>
                  <th className="py-2 px-2">120m</th>
                  <th className="py-2 px-2">Ráfagas</th>
                  <th className="py-2 px-2">Lluvia %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {weather.hourly?.map((h: any) => (
                  <tr key={h.time} className="hover:bg-[#00ff88]/[0.04]">
                    <td className="py-2 px-2 text-slate-200 font-semibold sticky left-0 bg-[#090f1d] z-10">{h.time}</td>
                    <td className={`py-2 px-2 font-bold ${getWindColor(h.wind10m)}`}>{h.wind10m.toFixed(1)}</td>
                    <td className={`py-2 px-2 font-bold ${getWindColor(h.wind80m)}`}>{h.wind80m.toFixed(1)}</td>
                    <td className={`py-2 px-2 font-bold ${getWindColor(h.wind120m)}`}>{h.wind120m.toFixed(1)}</td>
                    <td className={`py-2 px-2 font-bold ${getWindColor(h.gusts)}`}>{h.gusts.toFixed(1)}</td>
                    <td className="py-2 px-2 text-slate-300">{h.precipProb}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PRONÓSTICO DE 5 DÍAS */}
          <div className="bg-[#090f1d]/95 border border-white/10 rounded-2xl p-5 overflow-x-auto">
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded bg-[#00ff88] text-[#050811]">
              Pronóstico de 5 Días
            </span>
            <table className="w-full text-left border-collapse text-xs mt-3">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase">
                  <th className="py-2 px-2 sticky left-0 bg-[#090f1d] z-10">Día</th>
                  <th className="py-2 px-2">Condición</th>
                  <th className="py-2 px-2">Temp Min / Máx</th>
                  <th className="py-2 px-2">Viento Máx</th>
                  <th className="py-2 px-2">Ráfagas</th>
                  <th className="py-2 px-2">Lluvia %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {weather.daily?.map((d: any) => {
                  const info = WEATHER_CODES[d.code] || { label: 'Variable', icon: '⛅' };
                  const dayLabel = new Date(d.date + 'T12:00:00').toLocaleDateString('es-MX', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  });
                  return (
                    <tr key={d.date} className="hover:bg-[#00ff88]/[0.04]">
                      <td className="py-2.5 px-2 font-semibold text-white capitalize sticky left-0 bg-[#090f1d] z-10 whitespace-nowrap">{dayLabel}</td>
                      <td className="py-2.5 px-2 text-slate-300">{info.icon} {info.label}</td>
                      <td className="py-2.5 px-2 font-mono text-slate-200">
                        {d.tempMin.toFixed(1)}° / {d.tempMax.toFixed(1)}°C
                      </td>
                      <td className={`py-2.5 px-2 font-mono font-bold ${getWindColor(d.windMax)}`}>
                        {d.windMax.toFixed(1)} m/s
                      </td>
                      <td className={`py-2.5 px-2 font-mono font-bold ${getWindColor(d.gustsMax)}`}>
                        {d.gustsMax.toFixed(1)} m/s
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-300">{d.precipProb}%</td>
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