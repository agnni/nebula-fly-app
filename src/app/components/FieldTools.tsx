'use client';

import { useLanguage } from './LanguageProvider';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  BatteryCharging,
  Timer,
  CheckSquare,
  RotateCcw,
  Play,
  Pause,
  Flag,
  UserPlus,
  Trophy,
  Trash2,
  Wifi,
  Share2,
} from 'lucide-react';
import BatteryCalculator from './BatteryCalculator';
import VtxCoordinator, { type Reservation } from './VtxCoordinator';
import { ANALOG_CHANNELS, type VtxChannel } from '../lib/vtxCatalog';

type PilotOption = {
  id: string;
  nombre_piloto: string;
  tag_piloto?: string | null;
};

type RacerSession = {
  id: string;
  name: string;
  laps: number[];
  guest?: boolean;
};

const cellTypes = ['1S','2S','3S','4S','5S','6S','8S'] as const;
type CellType = typeof cellTypes[number];
type PackStatus = 'ready' | 'used' | 'charging' | 'retired';
type Pack = { status: PackStatus; flights: number };
type Inventory = Record<CellType, Pack[]>;
const freshPack = (): Pack => ({status:'ready', flights:0});
const freshInventory = (): Inventory => ({'1S':[], '2S':[], '3S':[], '4S':[], '5S':[], '6S':Array.from({length:6},freshPack), '8S':[]});

function readInventory(storageKey: string) {
  const packs = freshInventory();
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const saved = JSON.parse(raw);
      for (const type of cellTypes) {
        if (!Array.isArray(saved[type])) throw new Error('Invalid inventory');
        packs[type] = saved[type].slice(0, 100).map((pack: Pack) => {
          if (!pack || !['ready','used','charging','retired'].includes(pack.status) || !Number.isSafeInteger(pack.flights) || pack.flights < 0) {
            throw new Error('Invalid pack');
          }
          return { status: pack.status, flights: pack.flights };
        });
      }
    }
    return { packs, warning: '' };
  } catch {
    return { packs: freshInventory(), warning: 'No se pudo recuperar el inventario local.' };
  }
}

export default function FieldTools({
  pilots = [],
  currentPilotName = 'Yo (Piloto)',
  currentPilotId = null,
}: {
  pilots?: PilotOption[];
  currentPilotName?: string;
  currentPilotId?: string | null;
}) {
  const { translateUi, formatUi, lang } = useLanguage();
  // SALA EN VIVO (SUPABASE REALTIME)
  const [roomCode, setRoomCode] = useState<string>('');
  const [roomInput, setRoomInput] = useState<string>('');
  const [liveConnected, setLiveConnected] = useState<boolean>(false);

  // 1. INVENTARIO PERSONAL LIPO (local, independiente de la sala)
  const storageKey = `nebula-lipo-v1:${currentPilotId || 'guest'}`;
  const [initialInventory] = useState(() => readInventory(storageKey));
  const [inventory, updateInventory] = useState(initialInventory.packs);
  const [cellType, setCellType] = useState<CellType>('6S');
  const [storageWarning, setStorageWarning] = useState(initialInventory.warning);
  const [quantityInput, setQuantityInput] = useState('');
  const setInventory = (update: (current: Inventory) => Inventory) => {
    const next = update(inventory);
    updateInventory(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageWarning('');
    } catch {
      setStorageWarning("No se pudo guardar el inventario en este navegador.");
    }
  };
  const packs = inventory[cellType];
  const packCount = packs.length;
  const totalPacks = Object.values(inventory).reduce((n, list) => n+list.length,0);
  const totalFlights = Object.values(inventory).reduce((n,list)=>n+list.reduce((sum,p)=>sum+p.flights,0),0);
  const readyCount = packs.filter(p=>p.status==='ready').length;
  const updatePackCount = (next: number) => {
    if (!Number.isFinite(next)) return;
    const count = Math.max(0,Math.min(100,Math.trunc(next)));
    if (count < packCount && !confirm(translateUi("¿Retirar las últimas baterías? Se eliminará su historial de vuelos."))) return;
    setInventory(prev=>({...prev,[cellType]:Array.from({length:count},(_,i)=>prev[cellType][i] || freshPack())}));
    setQuantityInput('');
  };
  const changePack = (idx:number,status:PackStatus) => {
    setInventory(prev=>({...prev,[cellType]:prev[cellType].map((p,i)=>i!==idx ? p : {status,flights:p.flights+(p.status==='ready' && status==='used' ? 1 : 0)})}));
  };
  const statusLabels: Record<PackStatus,string> = {ready:'Lista',used:'Volada',charging:'Cargando',retired:'Fuera de servicio'};
  const statusColors: Record<PackStatus,string> = {ready:'border-[#00FF88]/40 bg-[#00FF88]/10 text-[#00FF88]',used:'border-red-500/40 bg-red-950/35 text-red-300',charging:'border-amber-400/40 bg-amber-400/10 text-amber-300',retired:'border-slate-500/40 bg-slate-800 text-slate-400'};

  // 3. CRONÓMETRO & LAP TIMER MULTIPILOTO
  const [racers, setRacers] = useState<RacerSession[]>([
    { id: 'me', name: currentPilotName, laps: [] },
  ]);
  const [activeRacerId, updateActiveRacerId] = useState<string>('me');
  const activeRacer = useRef('me');
  const setActiveRacerId = useCallback((id: string) => {
    activeRacer.current = id;
    updateActiveRacerId(id);
  }, []);
  const [newFriendName, setNewFriendName] = useState<string>('');
  const [selectedRegisteredId, setSelectedRegisteredId] = useState<string>('');

  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [lastSplitMs, setLastSplitMs] = useState(0);
  const startTimeRef = useRef<number | null>(null);

  // 4. COORDINADOR DE FRECUENCIAS RACEBAND 5.8GHz


  const [room, setRoom] = useState<{room_code: string; owner_pilot_id: string; revision: number; closed_at: string | null; lap_board: RacerSession[]; vtx_occupied: string[]; vtx_reservations: Record<string,string>; vtx_details?: Record<string,VtxChannel & {power:string}>} | null>(null);
  const [invite, setInvite] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const scope = useRef(roomCode);
  const retryLap = useRef<{racer_id:string; duration_ms:number; request_id:string; split:number} | null>(null);
  const [lapRetryPending, setLapRetryPending] = useState(false);
  const localRacers = racers.map(racer => racer.id === 'me' ? { ...racer, name: currentPilotName } : racer);

  const host = room?.owner_pilot_id === currentPilotId;
  const blocked = !!roomCode && (!room || !liveConnected || !!room.closed_at);
  const handleResetTimer = useCallback(() => {
    retryLap.current = null;
    startTimeRef.current = null;
    setLapRetryPending(false);
    setRunning(false);
    setElapsedMs(0);
    setLastSplitMs(0);
  }, []);
  const roomRevision = useRef(-1);
  const apply = useCallback((value: typeof room) => {
    if (!value || value.room_code !== scope.current || value.revision < roomRevision.current) return;
    roomRevision.current = value.revision;
    setRoom(value);
    if (!value.lap_board.some(racer => racer.id === activeRacer.current)) {
      handleResetTimer();
      setActiveRacerId(value.lap_board[0]?.id || 'me');
    }
  }, [handleResetTimer, setActiveRacerId]);
  const disconnect = useCallback(() => {
    scope.current = '';
    roomRevision.current = -1;
    setRoomCode('');
    setRoom(null);
    setInvite('');
    setLiveConnected(false);
    handleResetTimer();
    setActiveRacerId('me');
  }, [handleResetTimer, setActiveRacerId]);
  useEffect(() => {
    if (!roomCode || !currentPilotId) return;
    let alive = true;
    let reading = false;
    let refreshPending = false;
    const refresh = async () => {
      if (!alive) return;
      if (reading) {
        refreshPending = true;
        return;
      }
      reading = true;
      refreshPending = false;
      try {
        const {data, error} = await supabase.from('spot_sessions').select('*').eq('room_code', roomCode).maybeSingle();
        if (!alive) return;
        if (error) { setError(error.message); setLiveConnected(false); return; }
        if (!data) { disconnect(); setError("Sala no disponible / Room unavailable"); return; }
        apply(data);
      } finally {
        reading = false;
        if (alive && refreshPending) void refresh();
      }
    };
    const channel = supabase.channel(`spot-room-${roomCode}`, {
      config: { broadcast: { replication_ready: true } },
    })
      .on('system', {}, ({ extension, status }) => {
        if (!alive || extension !== 'postgres_changes') return;
        setLiveConnected(status === 'ok');
        if (status === 'ok') void refresh();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'spot_sessions', filter: `room_code=eq.${roomCode}` }, () => {
        if (!alive) return;
        setLiveConnected(true);
        void refresh();
      })
      .subscribe(status => {
        if (!alive) return;
        if (status !== 'SUBSCRIBED') setLiveConnected(false);
      });
    void refresh();
    const interval = setInterval(refresh, 15000);
    return () => { alive = false; clearInterval(interval); void supabase.removeChannel(channel); };
  }, [roomCode, currentPilotId, apply, disconnect]);
  const perform = async (fn: () => Promise<void>) => {
    if (lock.current) return false;
    lock.current = true; setPending(true); setError('');
    try { await fn(); return true; } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
    finally { lock.current = false; setPending(false); }
  };
  const enter = (create: boolean) => perform(async () => {
    const {data,error} = create ? await supabase.rpc('nebula_create_room') : await supabase.rpc('nebula_join_room',{p_room_code:roomInput.trim().toUpperCase()});
    if (error) throw new Error(error.message);
    if (typeof data !== 'string') throw new Error('Invalid room');
    handleResetTimer(); setActiveRacerId(currentPilotId || 'me'); setRoom(null); setInvite(''); setLiveConnected(false); roomRevision.current = -1; scope.current = data; setRoomCode(data); setRoomInput('');
  });
  const getInvite = (rotate: boolean) => perform(async () => {
    const {data,error} = await supabase.rpc('nebula_room_invite',{p_room_code:roomCode,p_rotate:rotate});
    if (error) throw new Error(error.message);
    setInvite(data);
  });
  const action = (name: string, payload: Record<string,unknown> = {}) => perform(async () => {
    const {data,error} = await supabase.rpc('nebula_room_action',{p_room_code:roomCode,p_action:name,p_payload:payload});
    if (error) throw new Error(error.message);
    if (name === 'leave_room') disconnect(); else apply(data);
    if (name === 'kick_member' || name === 'close_room') setInvite('');
  });
  const displayRacers = roomCode ? room?.lap_board || [] : localRacers;
  const sharedReservations: Reservation[] = Object.entries(room?.vtx_reservations || {}).map(([id, ownerId]) => {
    const detail = room?.vtx_details?.[id];
    const channel: VtxChannel = detail ? {...detail, id} : ANALOG_CHANNELS.find(c => c.id === id) || {id, system:'custom', label:id, centerMHz:null, bandwidthMHz:null};
    return {channel, ownerId, pilot: displayRacers.find(r => r.id === ownerId)?.name || pilots.find(p => p.id === ownerId)?.nombre_piloto || 'Piloto', power:detail?.power || 'N/D'};
  });
  useEffect(() => {
    if (!running) return;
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
    if (roomCode) { if (await action('add_guest', {name:trimmed})) setNewFriendName(''); return; }
    const id = `guest-${Date.now()}`;
    const nextRacers = [...racers, { id, name: trimmed, laps: [] }];
    setRacers(nextRacers);
    setActiveRacerId(id);
    setNewFriendName('');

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

  };

  const handleRecordLap = async () => {
    if (pending || blocked) return;
    const now = running && startTimeRef.current !== null ? performance.now()-startTimeRef.current : elapsedMs;
    const duration = Math.round(now-lastSplitMs);
    if (!retryLap.current && duration < 100) return;
    const lap = retryLap.current || {racer_id:activeRacerId,duration_ms:duration,request_id:crypto.randomUUID(),split:now};
    if (roomCode) {
      retryLap.current = lap;
      setLapRetryPending(true);
      if (!await action('record_lap',{racer_id:lap.racer_id,duration_ms:lap.duration_ms,request_id:lap.request_id})) return;
    } else setRacers(prev => prev.map(r => r.id === lap.racer_id ? {...r,laps:[...r.laps,lap.duration_ms]} : r));
    retryLap.current = null;
    setLapRetryPending(false);
    setLastSplitMs(lap.split);
  };

  const handleClearAllLaps = async () => {
    handleResetTimer();
    if (roomCode) { await action('clear_laps'); return; }
    const nextRacers = racers.map((r) => ({ ...r, laps: [] }));
    setRacers(nextRacers);

  };

  const leaderboard = displayRacers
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

  // 5. CHECKLIST PRE-VUELO INTERACTIVO
  const checklistItems = [
    'Tuercas de hélices apretadas y sentido correcto',
    'Antena VTX y RX firmemente conectadas (nunca armar sin antena)',
    'Doble strap de batería LiPo ajustado y cable balanceo sujeto',
    'Enlace RC activo y Failsafe / GPS Lock verificado en OSD',
    'Frecuencia, ancho de canal y potencia VTX confirmados con el grupo',
    'Zona de despegue despejada de personas y obstáculos',
  ];
  const [checkedList, setCheckedList] = useState<boolean[]>(Array(checklistItems.length).fill(false));
  const toggleCheck = (idx: number) => {
    setCheckedList((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-4 space-y-3 text-white">
        <p className="font-black text-sm flex items-center gap-2"><Wifi className="h-4 w-4 text-[#00FF88]"/> {translateUi("Salas en directo de Nebula")} · {roomCode ? room?.closed_at ? translateUi("Cerrada") : liveConnected && room ? translateUi("En vivo") : translateUi("Reconectando") : 'Individual'}</p>
        {!currentPilotId ? <p className="text-xs text-slate-300">{translateUi("Inicia sesión para compartir una sala. Las herramientas individuales siguen disponibles.")}</p> : !roomCode ? <div className="flex flex-wrap gap-2">
          <button disabled={pending} onClick={()=>enter(true)} className="bg-[#00FF88] text-black rounded-xl px-3 py-2 text-xs font-bold">{translateUi("Crear sala")}</button>
          <input value={roomInput} onChange={e=>setRoomInput(e.target.value)} placeholder={translateUi("Código de invitación")} maxLength={32} className="bg-[#050914] rounded-xl p-2 text-xs"/>
          <button disabled={pending || !/^[a-f0-9]{32}$/i.test(roomInput.trim())} onClick={()=>enter(false)} className="bg-sky-800 rounded-xl px-3 py-2 text-xs">{translateUi("Unirse")}</button>
        </div> : <div className="flex flex-wrap gap-2 items-center text-xs">
          {host && !room?.closed_at && <><button disabled={pending || blocked} onClick={()=>getInvite(false)}>{translateUi("Ver invitación")}</button><button disabled={pending || blocked} onClick={()=>getInvite(true)}>{translateUi("Regenerar")}</button>{invite && <><code className="break-all">{invite}</code><button onClick={async()=>{try {await navigator.clipboard.writeText(invite);} catch {setError(translateUi("No se pudo copiar"));}}}><Share2 className="h-4 w-4"/> {translateUi("Copiar")}</button></>}<button disabled={pending || blocked} onClick={()=>{if(confirm(translateUi("¿Cerrar sala?"))) void action('close_room');}}>{translateUi("Cerrar sala")}</button></>}
          {!host && !room?.closed_at && <button disabled={pending || blocked} onClick={()=>action('leave_room')}>{translateUi("Salir de sala")}</button>}
          <button disabled={pending} onClick={disconnect}>{translateUi("Modo individual")}</button>
        </div>}
        {error && <p role="alert" className="text-xs text-red-300">{translateUi(error)}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. INVENTARIO PERSONAL LIPO */}
        <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FF88]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF88]"><BatteryCharging className="h-4 w-4"/> {translateUi("Inventario LiPo")}</span>
            <span className="text-[10px] text-slate-400">{translateUi("Personal · guardado local")}</span>
          </div>
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-7">
            {cellTypes.map(t=><button key={t} onClick={()=>{setCellType(t);setQuantityInput('');}} className={`rounded-lg py-2 text-xs font-bold ${cellType===t?'bg-[#00FF88] text-black':'bg-white/5 text-slate-300'}`}>{t}<span className="block text-[10px]">{inventory[t].length}</span></button>)}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-[#050914] p-3 text-slate-400">{translateUi("Baterías totales")}<strong className="block text-2xl text-white">{totalPacks}</strong></div>
            <div className="rounded-xl bg-[#050914] p-3 text-slate-400">{translateUi("Vuelos registrados")}<strong className="block text-2xl text-[#00FF88]">{totalFlights}</strong></div>
          </div>
          <fieldset className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <strong className="text-white mr-auto">{translateUi("Inventario ")}{cellType}</strong>
              <button className="rounded-lg bg-white/10 px-3 py-2" onClick={()=>updatePackCount(packCount-1)} disabled={!packCount}>-1</button>
              <input aria-label={translateUi("Cantidad de baterías")} type="number" min={0} max={100} value={quantityInput || String(packCount)} onChange={e=>setQuantityInput(e.target.value)} onBlur={()=>{if(quantityInput!=='')updatePackCount(Number(quantityInput));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} className="w-16 rounded-lg bg-[#050914] border border-white/15 p-2 text-white"/>
              <button className="rounded-lg bg-white/10 px-3 py-2" onClick={()=>updatePackCount(packCount+1)} disabled={packCount>=100}>+1</button>
              <button className="rounded-lg bg-[#00FF88]/20 text-[#00FF88] px-3 py-2" onClick={()=>updatePackCount(packCount+5)} disabled={packCount>=100}>+5</button>
            </div>
            <div className="flex flex-wrap gap-2 text-[10px] text-slate-300">{(Object.keys(statusLabels) as PackStatus[]).map(status=><span key={status}>{translateUi(statusLabels[status])}: <strong>{packs.filter(p=>p.status===status).length}</strong></span>)}</div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-label={translateUi("Baterías listas")} aria-valuenow={readyCount} aria-valuemin={0} aria-valuemax={Math.max(1,packCount)}><div className="h-full bg-[#00FF88]" style={{width:`${packCount?readyCount/packCount*100:0}%`}}/></div>
            <p className="text-[10px] text-slate-400">{translateUi("Selecciona el estado de cada batería. Lista → Volada registra un vuelo; confirma la carga real antes de marcar Lista.")}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 max-h-96 overflow-y-auto">
              {packs.map((pack,idx)=><div key={idx} className={`rounded-xl border p-2 ${statusColors[pack.status]}`}><div className="flex justify-between text-xs font-bold"><span>#{idx+1}</span><span>{pack.flights} {translateUi("v.")}</span></div><select aria-label={formatUi("Estado batería {0} {1}", cellType, idx + 1)} value={pack.status} onChange={e=>changePack(idx,e.target.value as PackStatus)} className="mt-2 w-full rounded bg-[#050914] text-white text-[10px] p-1">{(Object.keys(statusLabels) as PackStatus[]).map(status=><option key={status} value={status}>{translateUi(statusLabels[status])}</option>)}</select></div>)}
            </div>
            {!packCount && <p className="text-xs text-slate-400">{translateUi("Sin baterías de este tipo. Añade las que llevas al spot.")}</p>}
            <div className="flex flex-wrap justify-between items-center gap-2 border-t border-white/10 pt-3 text-xs"><span className="text-slate-300">{readyCount}/{packCount} {translateUi("listas · ")}{packs.reduce((n,p)=>n+p.flights,0)} {translateUi("vuelos ")}{cellType}</span><button onClick={()=>{if(confirm(translateUi("¿Reiniciar los vuelos de todos los tipos? Se conservarán las cantidades y los estados actuales.")))setInventory(prev=>Object.fromEntries(Object.entries(prev).map(([type,list])=>[type,list.map(p=>({...p,flights:0}))])) as Inventory);}} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-slate-200"><RotateCcw className="h-3.5 w-3.5"/> {translateUi("Reiniciar vuelos")}</button></div>
          </fieldset>
          {storageWarning && <p role="alert" className="text-xs text-amber-300">{translateUi(storageWarning)}</p>}
        </div>

        {/* 2. CRONÓMETRO & LAP TIMER MULTIPILOTO (VS AMIGOS EN VIVO) */}
        <div className="space-y-4 rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-extrabold text-sky-300">
              <Timer className="h-4 w-4" />
              {translateUi("Cronómetro & Duelo de Vueltas (Sync en Vivo)")}</span>
            <button
              onClick={handleClearAllLaps}
              disabled={pending || blocked || (!!roomCode && !host)}
              className="text-[11px] font-bold text-slate-400 hover:text-white"
            >
              {translateUi("Limpiar tabla")}</button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <form onSubmit={handleAddFriend} className="flex gap-1.5">
              <input
                type="text"
                placeholder={translateUi("Agregar amigo invitado...")}
                value={newFriendName}
                onChange={(e) => setNewFriendName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050914] px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={pending || blocked}
                title={translateUi("Agregar amigo a la sesión")}
                className="inline-flex items-center gap-1 rounded-xl bg-[#00FF88] px-2.5 py-1.5 text-xs font-extrabold text-[#050914]"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            </form>

            {!roomCode && pilots.length > 0 && (
              <div className="flex gap-1.5">
                <select
                  value={selectedRegisteredId}
                  onChange={(e) => setSelectedRegisteredId(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050914] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">{translateUi("+ Piloto Nebula Fly...")}</option>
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
                  {translateUi("Añadir")}</button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {displayRacers.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  activeRacerId === r.id
                    ? 'border-[#00FF88] bg-[#00FF88]/20 text-[#00FF88]'
                    : 'border-white/10 bg-[#050914] text-slate-300'
                }`}
              >
                <button type="button" disabled={pending || running || lapRetryPending} onClick={() => {handleResetTimer(); setActiveRacerId(r.id);}}>
                  {r.name} ({r.laps.length})
                </button>
                {(!roomCode ? r.id !== 'me' : host && r.id !== currentPilotId) && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (roomCode) { if(confirm(translateUi("¿Retirar participante?"))) await action(r.guest ? 'remove_racer' : 'kick_member', r.guest ? {racer_id:r.id} : {pilot_id:r.id}); return; }
                      const nextRacers = racers.filter((item) => item.id !== r.id);
                      setRacers(nextRacers);
                      if (activeRacerId === r.id) setActiveRacerId('me');

                    }}
                    disabled={pending || blocked || running}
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
              {translateUi("Cronometrando a:")}{' '}
              <span className="text-[#00FF88]">
                {displayRacers.find((r) => r.id === activeRacerId)?.name}
              </span>
            </p>
            <p className="mt-1 font-mono text-4xl font-black tracking-wider text-white">
              {formatMs(elapsedMs)}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                disabled={blocked || pending}
                onClick={() => {
                  if (running && startTimeRef.current !== null) {
                    setElapsedMs(performance.now() - startTimeRef.current);
                    startTimeRef.current = null;
                  } else {
                    startTimeRef.current = performance.now() - elapsedMs;
                  }
                  setRunning(!running);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold ${
                  running ? 'bg-amber-400 text-black' : 'bg-[#00FF88] text-[#050914]'
                }`}
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? translateUi('Detener') : translateUi('Iniciar')}
              </button>
              <button
                onClick={handleRecordLap}
                disabled={blocked || pending || elapsedMs === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-xs font-extrabold text-sky-300 disabled:opacity-40"
              >
                <Flag className="h-3.5 w-3.5" /> {translateUi("Marcar Vuelta")}</button>
              <button
                disabled={pending}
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
              {translateUi("Tabla de vuelta rápida")}</div>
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
                          <strong className="text-white">{formatMs(r.best)}</strong><div className="text-[10px] text-slate-300">{translateUi("Prom: ")}{formatMs(r.avg ?? 0)} · Total: {formatMs(r.laps.reduce((a,b)=>a+b,0))}</div><details className="text-[10px]"><summary>{translateUi("Vueltas")}</summary>{r.laps.map((lap,i)=><div key={i}>#{i+1} · {formatMs(lap)}</div>)}</details>
                          {gapMs !== null && gapMs > 0 && (
                            <span className="ml-1.5 text-[10px] text-amber-300">
                              +{(gapMs / 1000).toFixed(2)}s
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-500">{translateUi("Sin vueltas")}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <BatteryCalculator />

{/* NEBULA RF PLANNER V2 */}
<div className="w-full min-w-0">
  <VtxCoordinator lang={lang} shared={roomCode ? {
    reservations: sharedReservations, pilotName: currentPilotName, pilotId: currentPilotId,
    host, blocked, pending,
    reserve: (channel, power) => action('reserve_rf', {...channel, id: channel.id.toUpperCase(), power}),
    release: id => action('release_rf', {id}),
  } : undefined} />
</div>
<div className="grid gap-6">
        <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FF88]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF88]">
              <CheckSquare className="h-4 w-4" />
              {translateUi("Checklist Pre-Vuelo en Campo")}</span>
            <button
              onClick={() => setCheckedList(Array(checklistItems.length).fill(false))}
              className="text-[11px] font-bold text-slate-400 hover:text-white"
            >
              {translateUi("Limpiar (")}{checkedList.filter(Boolean).length}/{checklistItems.length})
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
                <span>{translateUi(item)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
