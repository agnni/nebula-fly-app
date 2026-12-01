'use client';

import React, { useEffect, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Polygon,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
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

type ToolMode = 'pin' | 'distance' | 'area';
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
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function polygonAreaSqMeters(pts: [number, number][]): number {
  if (pts.length < 3) return 0;
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const [lat1, lon1] = pts[i];
    const [lat2, lon2] = pts[(i + 1) % pts.length];
    total += toRad(lon2 - lon1) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));
  }
  return Math.abs((total * R * R) / 2);
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

function MapInteractionHandler({
  toolMode,
  onSelectCoords,
  onAddMeasurePoint,
}: {
  toolMode: ToolMode;
  onSelectCoords: (lat: number, lng: number) => void;
  onAddMeasurePoint: (pt: [number, number]) => void;
}) {
  useMapEvents({
    click(e) {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (toolMode === 'pin') {
        onSelectCoords(lat, lng);
      } else {
        onAddMeasurePoint([lat, lng]);
      }
    },
  });
  return null;
}

export default function SpotMap({
  spots,
  selectedCoords,
  onSelectCoords,
  onSelectSpot,
  center,
}: {
  spots: SpotItem[];
  selectedCoords: { lat: number; lng: number } | null;
  onSelectCoords: (lat: number, lng: number) => void;
  onSelectSpot: (spot: SpotItem) => void;
  center: [number, number];
}) {
  const [toolMode, setToolMode] = useState<ToolMode>('pin');
  const [mapStyle, setMapStyle] = useState<MapStyle>('hybrid');
  const [showSpotsLayer, setShowSpotsLayer] = useState(true);
  const [measurePts, setMeasurePts] = useState<[number, number][]>([]);
  const [elevations, setElevations] = useState<number[]>([]);
  const [loadingElev, setLoadingElev] = useState(false);

  const validSpots = spots.filter((s) => s.latitud != null && s.longitud != null);

  let totalDistance = 0;
  const cumulativeDistances: number[] = [0];
  for (let i = 1; i < measurePts.length; i++) {
    totalDistance += haversineMeters(measurePts[i - 1], measurePts[i]);
    cumulativeDistances.push(totalDistance);
  }
  const areaSqM = polygonAreaSqMeters(measurePts);

  useEffect(() => {
    if (toolMode !== 'distance' || measurePts.length === 0) {
      setElevations([]);
      return;
    }
    const controller = new AbortController();
    const fetchElev = async () => {
      setLoadingElev(true);
      try {
        const lats = measurePts.map((p) => p[0]).join(',');
        const lngs = measurePts.map((p) => p[1]).join(',');
        const res = await fetch(
          `https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lngs}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (Array.isArray(data.elevation)) {
          setElevations(data.elevation);
        }
      } catch {
        // Ignorar abort
      }
      setLoadingElev(false);
    };
    fetchElev();
    return () => controller.abort();
  }, [measurePts, toolMode]);

  const removePointAt = (idxToRemove: number) => {
    setMeasurePts((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  const minElev = elevations.length ? Math.min(...elevations) : 0;
  const maxElev = elevations.length ? Math.max(...elevations) : 0;
  const elevDiff = maxElev - minElev;

  return (
    <div className="space-y-3">
      <div className="relative h-[470px] w-full overflow-hidden rounded-2xl border border-sky-400/20 shadow-2xl">
        {/* BARRA DE HERRAMIENTAS (MARCAR SPOT / DISTANCIA / ÁREA) */}
        <div className="absolute left-3 top-14 sm:left-12 sm:top-3 z-[1000] flex max-w-[calc(100%-1.5rem)] items-center gap-1 overflow-x-auto rounded-xl border border-white/15 bg-[#050914]/90 p-1 backdrop-blur-md">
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
            <span className="hidden sm:inline">/ Pin</span>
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
            <span>Distancia</span>
            <span className="hidden md:inline">& Perfil</span>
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
            <span>Área</span>
          </button>
        </div>

        {/* SELECTOR DE CAPAS SUPERIOR DERECHA */}
        <div className="absolute right-2 top-2 sm:right-3 sm:top-3 z-[1000] flex max-w-[calc(100%-3.5rem)] sm:max-w-none items-center gap-1 overflow-x-auto rounded-xl border border-white/15 bg-[#050914]/90 p-1 backdrop-blur-md">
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

        {/* TELEMETRÍA FLOTANTE DE MEDICIÓN */}
        {(toolMode === 'distance' || toolMode === 'area') && (
          <div className="absolute bottom-10 sm:bottom-4 left-3 sm:left-4 z-[1000] flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border border-[#00FF88]/40 bg-[#050914]/95 px-3.5 py-2 text-xs text-white shadow-xl">
            <div className="min-w-0">
              {toolMode === 'distance' ? (
                <span className="block truncate">
                  📏 Distancia:{' '}
                  <strong className="text-[#00FF88]">
                    {totalDistance >= 1000
                      ? `${(totalDistance / 1000).toFixed(2)} km`
                      : `${Math.round(totalDistance)} m`}
                  </strong>{' '}
                  ({measurePts.length} pts)
                </span>
              ) : (
                <span className="block truncate">
                  📐 Área:{' '}
                  <strong className="text-[#00FF88]">
                    {areaSqM >= 10000
                      ? `${(areaSqM / 10000).toFixed(2)} ha`
                      : `${Math.round(areaSqM).toLocaleString()} m²`}
                  </strong>{' '}
                  ({measurePts.length} vértices)
                </span>
              )}
              <p className="text-[10px] text-slate-400">Toca el mapa para agregar puntos</p>
            </div>
            {measurePts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMeasurePts([]);
                  setElevations([]);
                }}
                title="Borrar todos los puntos"
                className="shrink-0 rounded-lg bg-red-950/80 p-1.5 text-red-300 hover:bg-red-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <MapContainer center={center} zoom={13} className="h-full w-full">
          {mapStyle === 'street' && (
            <TileLayer
              attribution='© OpenStreetMap'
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

          <RecenterMap center={center} />
          <MapInteractionHandler
            toolMode={toolMode}
            onSelectCoords={onSelectCoords}
            onAddMeasurePoint={(pt) => setMeasurePts((prev) => [...prev, pt])}
          />

          {selectedCoords && (
            <Marker position={[selectedCoords.lat, selectedCoords.lng]} icon={draftPinIcon}>
              <Popup className="nebula-popup">
                <div className="text-xs font-bold text-amber-300">
                  📍 Nuevo Pin Seleccionado
                  <br />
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
                        <span className="text-slate-400">Riesgo:</span>{' '}
                        <strong className="text-amber-300">{spot.nivel_riesgo}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Acceso:</span>{' '}
                        <strong className="text-white">{spot.acceso || 'Libre / Público'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Señal RF:</span>{' '}
                        <strong className="text-cyan-300">
                          {spot.interferencia_rf || 'Limpia (Baja)'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Horario:</span>{' '}
                        <strong className="text-emerald-300">
                          {spot.mejor_horario || 'Cualquier hora'}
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

      {/* PERFIL DE ELEVACIÓN TOPOGRÁFICA INTERACTIVO CON LISTA DE PUNTOS Y BORRADO INDIVIDUAL */}
      {toolMode === 'distance' && measurePts.length >= 1 && (
        <div className="space-y-4 rounded-2xl border border-sky-400/20 bg-[#091124] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-[#00FF88]">
              <Mountain className="h-4 w-4" />
              Perfil de Elevación del Terreno (AMSL)
            </div>
            {elevations.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <span>
                  Mín: <strong>{Math.round(minElev)} m</strong>
                </span>
                <span>
                  Máx: <strong>{Math.round(maxElev)} m</strong>
                </span>
                <span className="text-amber-300">
                  Desnivel: <strong>{Math.round(elevDiff)} m</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMeasurePts([]);
                    setElevations([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-950/70 px-2 py-1 text-[10px] font-bold text-red-300 hover:bg-red-900"
                >
                  <Trash2 className="h-3 w-3" /> Limpiar todo
                </button>
              </div>
            )}
          </div>

          {loadingElev ? (
            <p className="text-xs text-slate-400">Calculando altitud de los puntos...</p>
          ) : elevations.length >= 2 ? (
            <svg viewBox="0 0 400 75" className="h-24 w-full overflow-visible">
              <defs>
                <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00FF88" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#00FF88" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {(() => {
                const span = Math.max(1, maxElev - minElev);
                const coordsSvg = elevations.map((el, idx) => {
                  const x = (idx / (elevations.length - 1)) * 400;
                  const y = 60 - ((el - minElev) / span) * 45;
                  return { x, y, el };
                });
                const pointsStr = coordsSvg.map((c) => `${c.x},${c.y}`).join(' ');
                const areaPath = `M 0,68 L ${pointsStr} L 400,68 Z`;
                return (
                  <>
                    <path d={areaPath} fill="url(#elevGrad)" />
                    <polyline
                      fill="none"
                      stroke="#00FF88"
                      strokeWidth="2.5"
                      points={pointsStr}
                    />
                    {coordsSvg.map((c, idx) => (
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
                          P{idx + 1} ({Math.round(c.el)}m)
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          ) : (
            <p className="text-xs text-slate-400">
              Marca al menos 2 puntos en el mapa para trazar la curva de elevación.
            </p>
          )}

          {/* TARJETAS DE PUNTOS CON OPCIÓN DE ELIMINAR PUNTO INDIVIDUAL */}
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {measurePts.map((pt, idx) => {
              const elev = elevations[idx];
              const prevElev = idx > 0 ? elevations[idx - 1] : null;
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
                      Dist:{' '}
                      {distFromStart >= 1000
                        ? `${(distFromStart / 1000).toFixed(2)} km`
                        : `${Math.round(distFromStart)} m`}{' '}
                      · {pt[0].toFixed(4)}, {pt[1].toFixed(4)}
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