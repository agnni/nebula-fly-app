'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  BatteryCharging,
  Timer,
  Radio,
  CheckSquare,
  RotateCcw,
  Play,
  Pause,
  Flag,
  Zap,
  UserPlus,
  Trophy,
  Trash2,
  Wifi,
  Share2,
} from 'lucide-react';

type PilotOption = {
  id: string;
  nombre_piloto: string;
  tag_piloto?: string | null;
};

type RacerSession = {
  id: string;
  name: string;
  laps: number[];
};

export default function FieldTools({
  pilots = [],
  currentPilotName = 'Yo (Piloto)',
}: {
  pilots?: PilotOption[];
  currentPilotName?: string;
}) {
  // SALA EN VIVO (SUPABASE REALTIME)
  const [roomCode, setRoomCode] = useState<string>('NEBULA-01');
  const [roomInput, setRoomInput] = useState<string>('NEBULA-01');
  const [liveConnected, setLiveConnected] = useState<boolean>(false);

  // 1. CONTADOR DE BATERÍAS LIPO
  const [packCount, setPackCount] = useState<number>(6);
  const [cellType, setCellType] = useState<'1S' | '2S' | '4S' | '6S'>('6S');
  const [usedPacks, setUsedPacks] = useState<boolean[]>(Array(6).fill(false));

  const updatePackCount = (next: number) => {
    const clamped = Math.max(1, Math.min(16, next));
    setPackCount(clamped);
    setUsedPacks((prev) => {
      const copy = [...prev];
      while (copy.length < clamped) copy.push(false);
      return copy.slice(0, clamped);
    });
  };

  const togglePack = (idx: number) => {
    setUsedPacks((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const flownCount = usedPacks.filter(Boolean).length;

  // 2. CALCULADORA RÁPIDA DE VOLTAJE POR CELDA
  const [calcCells, setCalcCells] = useState<number>(6);
  const [totalVoltage, setTotalVoltage] = useState<string>('22.8');
  const parsedV = parseFloat(totalVoltage) || 0;
  const perCell = calcCells > 0 ? parsedV / calcCells : 0;

  const getCellHealth = (v: number) => {
    if (v <= 0) return { label: 'Ingresa voltaje', color: 'text-slate-400' };
    if (v >= 4.22) return { label: 'LiHV Full (4.35V max)', color: 'text-cyan-300' };
    if (v >= 4.15) return { label: '100% Cargada', color: 'text-[#00FF88]' };
    if (v >= 3.85) return { label: 'Buena carga de vuelo', color: 'text-emerald-300' };
    if (v >= 3.78) return { label: 'Storage / Media carga', color: 'text-sky-300' };
    if (v >= 3.55) return { label: 'Aterrizar pronto', color: 'text-amber-300' };
    return { label: '⚠️ Voltaje crítico (Daño LiPo)', color: 'text-red-400' };
  };

  // 3. CRONÓMETRO & LAP TIMER MULTIPILOTO
  const [racers, setRacers] = useState<RacerSession[]>([
    { id: 'me', name: currentPilotName, laps: [] },
  ]);
  const [activeRacerId, setActiveRacerId] = useState<string>('me');
  const [newFriendName, setNewFriendName] = useState<string>('');
  const [selectedRegisteredId, setSelectedRegisteredId] = useState<string>('');

  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [lastSplitMs, setLastSplitMs] = useState(0);
  const startTimeRef = useRef<number | null>(null);

  // 4. COORDINADOR DE FRECUENCIAS RACEBAND 5.8GHz
  const [busyChannels, setBusyChannels] = useState<string[]>(['R1', 'R4']);

  // SINCRONIZACIÓN REALTIME CON SUPABASE
  const pushRoomState = async (
    nextChannels: string[],
    nextRacers: RacerSession[],
    targetRoom = roomCode
  ) => {
    await supabase.from('spot_sessions').upsert({
      room_code: targetRoom,
      vtx_occupied: nextChannels,
      lap_board: nextRacers,
      updated_at: new Date().toISOString(),
    });
  };

  useEffect(() => {
    let isMounted = true;
    const cleanCode = roomCode.trim().toUpperCase() || 'NEBULA-01';

    const initRoom = async () => {
      const { data } = await supabase
        .from('spot_sessions')
        .select('*')
        .eq('room_code', cleanCode)
        .maybeSingle();

      if (!isMounted) return;

      if (data) {
        if (Array.isArray(data.vtx_occupied)) {
          setBusyChannels(data.vtx_occupied as string[]);
        }
        if (Array.isArray(data.lap_board) && data.lap_board.length > 0) {
          setRacers(data.lap_board as RacerSession[]);
        }
      } else {
        await supabase.from('spot_sessions').upsert({
          room_code: cleanCode,
          vtx_occupied: ['R1', 'R4'],
          lap_board: [{ id: 'me', name: currentPilotName, laps: [] }],
        });
      }
      setLiveConnected(true);
    };

    initRoom();

    const channel = supabase
      .channel(`spot-room-${cleanCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'spot_sessions',
          filter: `room_code=eq.${cleanCode}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (!row) return;
          if (Array.isArray(row.vtx_occupied)) {
            setBusyChannels(row.vtx_occupied);
          }
          if (Array.isArray(row.lap_board) && row.lap_board.length > 0) {
            setRacers(row.lap_board);
          }
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      setLiveConnected(false);
      supabase.removeChannel(channel);
    };
  }, [roomCode]);

  useEffect(() => {
    setRacers((prev) =>
      prev.map((r) => (r.id === 'me' ? { ...r, name: currentPilotName } : r))
    );
  }, [currentPilotName]);

  useEffect(() => {
    if (!running) return;
    startTimeRef.current = performance.now() - elapsedMs;
    const interval = setInterval(() => {
      if (startTimeRef.current !== null) {
        setElapsedMs(performance.now() - startTimeRef.current);
      }
    }, 30);
    return () => clearInterval(interval);
  }, [running]);

  const formatMs = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const centis = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
      centis
    ).padStart(2, '0')}`;
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFriendName.trim();
    if (!trimmed) return;
    const id = `guest-${Date.now()}`;
    const nextRacers = [...racers, { id, name: trimmed, laps: [] }];
    setRacers(nextRacers);
    setActiveRacerId(id);
    setNewFriendName('');
    await pushRoomState(busyChannels, nextRacers);
  };

  const handleAddRegisteredPilot = async () => {
    if (!selectedRegisteredId) return;
    const found = pilots.find((p) => p.id === selectedRegisteredId);
    if (!found) return;
    if (racers.some((r) => r.id === found.id)) {
      setActiveRacerId(found.id);
      return;
    }
    const displayName = found.tag_piloto
      ? `${found.nombre_piloto} (@${found.tag_piloto})`
      : found.nombre_piloto;
    const nextRacers = [...racers, { id: found.id, name: displayName, laps: [] }];
    setRacers(nextRacers);
    setActiveRacerId(found.id);
    setSelectedRegisteredId('');
    await pushRoomState(busyChannels, nextRacers);
  };

  const handleRecordLap = async () => {
    if (elapsedMs <= 0) return;
    const lapDuration = Math.max(10, elapsedMs - lastSplitMs);
    setLastSplitMs(elapsedMs);
    const nextRacers = racers.map((r) =>
      r.id === activeRacerId ? { ...r, laps: [...r.laps, lapDuration] } : r
    );
    setRacers(nextRacers);
    await pushRoomState(busyChannels, nextRacers);
  };

  const handleResetTimer = () => {
    setRunning(false);
    setElapsedMs(0);
    setLastSplitMs(0);
  };

  const handleClearAllLaps = async () => {
    handleResetTimer();
    const nextRacers = racers.map((r) => ({ ...r, laps: [] }));
    setRacers(nextRacers);
    await pushRoomState(busyChannels, nextRacers);
  };

  const leaderboard = racers
    .map((r) => {
      const best = r.laps.length > 0 ? Math.min(...r.laps) : null;
      const avg =
        r.laps.length > 0 ? r.laps.reduce((acc, v) => acc + v, 0) / r.laps.length : null;
      return { ...r, best, avg };
    })
    .sort((a, b) => {
      if (a.best === null && b.best === null) return 0;
      if (a.best === null) return 1;
      if (b.best === null) return -1;
      return a.best - b.best;
    });

  const fastestOverall = leaderboard.find((r) => r.best !== null)?.best ?? null;

  const racebandChannels = [
    { id: 'R1', freq: '5658 MHz' },
    { id: 'R2', freq: '5695 MHz' },
    { id: 'R3', freq: '5732 MHz' },
    { id: 'R4', freq: '5769 MHz' },
    { id: 'R5', freq: '5806 MHz' },
    { id: 'R6', freq: '5843 MHz' },
    { id: 'R7', freq: '5880 MHz' },
    { id: 'R8', freq: '5917 MHz' },
  ];

  const toggleChannel = async (id: string) => {
    const nextChannels = busyChannels.includes(id)
      ? busyChannels.filter((c) => c !== id)
      : [...busyChannels, id];
    setBusyChannels(nextChannels);
    await pushRoomState(nextChannels, racers);
  };

  // 5. CHECKLIST PRE-VUELO INTERACTIVO
  const checklistItems = [
    'Tuercas de hélices apretadas y sentido correcto',
    'Antena VTX y RX firmemente conectadas (nunca armar sin antena)',
    'Doble strap de batería LiPo ajustado y cable balanceo sujeto',
    'Enlace RC activo y Failsafe / GPS Lock verificado en OSD',
    'Potencia VTX y canal Raceband confirmados con el grupo',
    'Zona de despegue despejada de personas y obstáculos',
  ];
  const [checkedList, setCheckedList] = useState<boolean[]>(Array(checklistItems.length).fill(false));
  const toggleCheck = (idx: number) => {
    setCheckedList((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <div className="space-y-6">
      {/* BARRA DE SALA EN VIVO REALTIME ENTRE CELULARES */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#00FF88]/30 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-4">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-2.5 w-2.5 rounded-full ${
              liveConnected ? 'animate-pulse bg-[#00FF88]' : 'bg-amber-400'
            }`}
          />
          <div>
            <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white">
              <Wifi className="h-3.5 w-3.5 text-[#00FF88]" />
              Sala en Vivo en el Spot · {roomCode}
            </p>
            <p className="text-[11px] text-slate-300">
              Comparte este código con tus amigos en el spot para sincronizar canales VTX y tiempos en vivo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
            placeholder="Código de sala..."
            className="w-32 rounded-xl border border-white/15 bg-[#050914] px-3 py-1.5 font-mono text-xs font-bold uppercase text-white"
          />
          <button
            type="button"
            onClick={() => setRoomCode(roomInput.trim().toUpperCase() || 'NEBULA-01')}
            className="rounded-xl bg-[#00FF88] px-3 py-1.5 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
          >
            Conectar Sala
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(roomCode);
              alert(`Código de sala "${roomCode}" copiado al portapapeles.`);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <Share2 className="h-3.5 w-3.5 text-[#00FF88]" /> Copiar
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. CONTADOR DE BATERÍAS LIPO */}
        <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FF88]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF88]">
              <BatteryCharging className="h-4 w-4" />
              Contador de Baterías LiPo
            </span>
            <div className="flex gap-1">
              {(['1S', '2S', '4S', '6S'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setCellType(t)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    cellType === t
                      ? 'bg-[#00FF88] text-[#050914]'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#050914] p-4">
            <div>
              <p className="text-xs text-slate-400">Total de packs llevados al spot</p>
              <p className="text-2xl font-black text-white">
                {packCount} <span className="text-sm text-[#00FF88]">{cellType}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updatePackCount(packCount - 1)}
                className="h-9 w-9 rounded-xl border border-white/15 bg-white/5 text-base font-black text-white hover:bg-white/15"
              >
                −
              </button>
              <button
                onClick={() => updatePackCount(packCount + 1)}
                className="h-9 w-9 rounded-xl border border-white/15 bg-white/5 text-base font-black text-white hover:bg-white/15"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {usedPacks.map((used, idx) => (
              <button
                key={idx}
                onClick={() => togglePack(idx)}
                className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs font-extrabold transition ${
                  used
                    ? 'border-red-500/40 bg-red-950/35 text-red-300 line-through opacity-75'
                    : 'border-[#00FF88]/40 bg-[#00FF88]/10 text-[#00FF88] hover:bg-[#00FF88]/20'
                }`}
              >
                <span>#{idx + 1}</span>
                <span className="text-[10px] font-semibold">{used ? 'Volada' : 'Lista'}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
            <span className="text-slate-300">
              Listas: <strong className="text-[#00FF88]">{packCount - flownCount}</strong> · Voladas:{' '}
              <strong className="text-red-300">{flownCount}</strong>
            </span>
            <button
              onClick={() => setUsedPacks(Array(packCount).fill(false))}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 font-bold text-slate-200 hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reiniciar Sesión
            </button>
          </div>
        </div>

        {/* 2. CRONÓMETRO & LAP TIMER MULTIPILOTO (VS AMIGOS EN VIVO) */}
        <div className="space-y-4 rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-extrabold text-sky-300">
              <Timer className="h-4 w-4" />
              Cronómetro & Duelo de Vueltas (Sync en Vivo)
            </span>
            <button
              onClick={handleClearAllLaps}
              className="text-[11px] font-bold text-slate-400 hover:text-white"
            >
              Limpiar tabla
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <form onSubmit={handleAddFriend} className="flex gap-1.5">
              <input
                type="text"
                placeholder="Agregar amigo invitado..."
                value={newFriendName}
                onChange={(e) => setNewFriendName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050914] px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                title="Agregar amigo a la sesión"
                className="inline-flex items-center gap-1 rounded-xl bg-[#00FF88] px-2.5 py-1.5 text-xs font-extrabold text-[#050914]"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            </form>

            {pilots.length > 0 && (
              <div className="flex gap-1.5">
                <select
                  value={selectedRegisteredId}
                  onChange={(e) => setSelectedRegisteredId(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050914] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">+ Piloto Nebula Fly...</option>
                  {pilots.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.tag_piloto || p.nombre_piloto}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddRegisteredPilot}
                  className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-2.5 py-1.5 text-xs font-extrabold text-sky-300 hover:bg-sky-500/30"
                >
                  Añadir
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {racers.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  activeRacerId === r.id
                    ? 'border-[#00FF88] bg-[#00FF88]/20 text-[#00FF88]'
                    : 'border-white/10 bg-[#050914] text-slate-300'
                }`}
              >
                <button type="button" onClick={() => setActiveRacerId(r.id)}>
                  {r.name} ({r.laps.length})
                </button>
                {r.id !== 'me' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const nextRacers = racers.filter((item) => item.id !== r.id);
                      setRacers(nextRacers);
                      if (activeRacerId === r.id) setActiveRacerId('me');
                      await pushRoomState(busyChannels, nextRacers);
                    }}
                    className="ml-1 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#050914] p-4 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Cronometrando a:{' '}
              <span className="text-[#00FF88]">
                {racers.find((r) => r.id === activeRacerId)?.name}
              </span>
            </p>
            <p className="mt-1 font-mono text-4xl font-black tracking-wider text-white">
              {formatMs(elapsedMs)}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => setRunning(!running)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold ${
                  running ? 'bg-amber-400 text-black' : 'bg-[#00FF88] text-[#050914]'
                }`}
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? 'Pausar' : 'Iniciar'}
              </button>
              <button
                onClick={handleRecordLap}
                disabled={elapsedMs === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-xs font-extrabold text-sky-300 disabled:opacity-40"
              >
                <Flag className="h-3.5 w-3.5" /> Marcar Vuelta
              </button>
              <button
                onClick={handleResetTimer}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" /> 00:00
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#050914] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              Tabla Ranked de Vuelta Rápida (Sala {roomCode})
            </div>
            <div className="space-y-1.5">
              {leaderboard.map((r, idx) => {
                const gapMs =
                  r.best !== null && fastestOverall !== null ? r.best - fastestOverall : null;
                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                      idx === 0 && r.best !== null
                        ? 'border border-[#00FF88]/40 bg-[#00FF88]/10'
                        : 'bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-[#00FF88]">#{idx + 1}</span>
                      <span className="font-bold text-white">{r.name}</span>
                      <span className="text-[10px] text-slate-400">({r.laps.length} vts)</span>
                    </div>
                    <div className="font-mono text-xs">
                      {r.best !== null ? (
                        <>
                          <strong className="text-white">{formatMs(r.best)}</strong>
                          {gapMs !== null && gapMs > 0 && (
                            <span className="ml-1.5 text-[10px] text-amber-300">
                              +{(gapMs / 1000).toFixed(2)}s
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-500">Sin vueltas</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. CALCULADORA RÁPIDA DE VOLTAJE POR CELDA */}
      <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-2.5 py-1 text-xs font-extrabold text-cyan-300">
              <Zap className="h-4 w-4" />
              Calculadora Rápida de Voltaje por Celda (LiPo / LiHV)
            </span>
            <p className="mt-1 text-xs text-slate-400">
              Ingresa el voltaje total que marca tu checker o tus gafas para conocer el estado real por celda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={calcCells}
              onChange={(e) => setCalcCells(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs font-bold text-white"
            >
              {[1, 2, 3, 4, 6, 8].map((c) => (
                <option key={c} value={c}>
                  {c}S ({c} {c === 1 ? 'celda' : 'celdas'})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="0.1"
                value={totalVoltage}
                onChange={(e) => setTotalVoltage(e.target.value)}
                className="w-24 rounded-xl border border-white/15 bg-[#050914] px-3 py-2 font-mono text-sm font-bold text-white"
              />
              <span className="text-xs font-bold text-slate-400">V totales</span>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#050914] px-4 py-2 text-right">
              <p className="font-mono text-base font-black text-white">
                {perCell.toFixed(2)} V / celda
              </p>
              <p className={`text-[11px] font-bold ${getCellHealth(perCell).color}`}>
                {getCellHealth(perCell).label}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. COORDINADOR DE FRECUENCIAS VTX (REALTIME) + CHECKLIST PRE-VUELO */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500/15 px-2.5 py-1 text-xs font-extrabold text-purple-300">
              <Radio className="h-4 w-4" />
              Coordinador VTX en Vivo ({roomCode})
            </span>
            <span className="text-[11px] text-slate-400">Sincronizado en tiempo real</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Toca un canal para apartarlo en el spot (recomendado: R1, R3, R6, R8 para evitar pisarse video).
          </p>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {racebandChannels.map((ch) => {
              const isBusy = busyChannels.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  onClick={() => toggleChannel(ch.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    isBusy
                      ? 'border-red-500/50 bg-red-950/40 text-red-300'
                      : 'border-[#00FF88]/40 bg-[#00FF88]/10 text-[#00FF88] hover:bg-[#00FF88]/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black">{ch.id}</span>
                    <span className="text-[9px] font-bold uppercase">
                      {isBusy ? 'EN USO' : 'LIBRE'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] opacity-80">{ch.freq}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FF88]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF88]">
              <CheckSquare className="h-4 w-4" />
              Checklist Pre-Vuelo en Campo
            </span>
            <button
              onClick={() => setCheckedList(Array(checklistItems.length).fill(false))}
              className="text-[11px] font-bold text-slate-400 hover:text-white"
            >
              Limpiar ({checkedList.filter(Boolean).length}/{checklistItems.length})
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {checklistItems.map((item, idx) => (
              <button
                key={idx}
                onClick={() => toggleCheck(idx)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  checkedList[idx]
                    ? 'border-[#00FF88]/40 bg-[#00FF88]/10 text-slate-300 line-through'
                    : 'border-white/10 bg-[#050914] text-white hover:border-white/25'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-black ${
                    checkedList[idx]
                      ? 'border-[#00FF88] bg-[#00FF88] text-[#050914]'
                      : 'border-slate-500'
                  }`}
                >
                  {checkedList[idx] ? '✓' : ''}
                </span>
                <span>{item}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}