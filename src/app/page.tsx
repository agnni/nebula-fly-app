'use client';

import React, { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from './lib/supabase';
import { DICT, type Lang } from './lib/i18n';
import type { SpotItem } from './components/SpotMap';
import WeatherPreFlight from './components/WeatherPreFlight';
import FieldTools from './components/FieldTools';
import {
  Trophy,
  Flame,
  Film,
  MapPin,
  Play,
  FolderUp,
  Sparkles,
  Shield,
  Users,
  CheckCircle2,
  ExternalLink,
  LogIn,
  LogOut,
  Plus,
  X,
  ShieldCheck,
  Clock,
  AlertCircle,
  Navigation,
  MessageSquare,
  Send,
  Heart,
  User,
  Video,
  Scale,
  Edit3,
  Trash2,
  Search,
  Globe,
  Bookmark,
  BookmarkCheck,
  Save,
  CloudSun,
  KeyRound,
  UserCheck,
  Wrench,
  Gamepad2,
  Zap,
  Crown,
  Award,
  Link2,
  Cpu,
  Radio,
  Eye,
  Download,
  Star,
} from 'lucide-react';

const SpotMap = dynamic(() => import('./components/SpotMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[470px] items-center justify-center rounded-2xl border border-sky-400/15 bg-[#091124] text-xs text-slate-400">
      Cargando mapa táctico...
    </div>
  ),
});

const NEBULA_LOGO_URL =
  'https://res.cloudinary.com/daifyupev/image/upload/v1782199978/NebulaFlyLogo_q929rx.jpg';

type Pilot = {
  id: string;
  legacy_id: string;
  auth_user_id: string | null;
  nombre_piloto: string;
  tag_piloto?: string | null;
  nombre_corto: string;
  role: string;
  tier_actual: string;
  xp_total: number;
  retos_completados: number;
  xp_sim?: number;
  tier_sim?: string;
  retos_sim_completados?: number;
  status: string;
  especialidad: string;
  estilos_vuelo?: string;
  drone_principal: string;
  foto_url: string | null;
  bio?: string | null;
  gear_setup?: string | null;
  instagram?: string | null;
  youtube?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
  website?: string | null;
};

type Challenge = {
  id: string;
  nivel: string;
  tier_objetivo: string;
  truco: string;
  descripcion: string;
  video_referencia: string | null;
  tipo: string;
  xp_base: number;
  bonus_xp?: number;
  xp_superior: number;
  drive_entrega: string | null;
  boss_challenge: boolean;
  featured?: boolean;
  dificultad_visual: string;
  modo?: 'irl' | 'sim';
};

type SpotComment = {
  id: string;
  spot_id: string;
  comentario: string;
  created_at: string;
  pilots?: { nombre_piloto: string };
};

type VideoPost = {
  id: string;
  pilot_id: string;
  titulo: string;
  video_url: string;
  categoria: string;
  drone_usado: string;
  spot_nombre: string | null;
  likes_count: number;
  tipo_seccion: string;
  estado: string;
  created_at: string;
  pilots?: { nombre_piloto: string; foto_url: string | null };
};

type Submission = {
  id: string;
  pilot_id: string;
  challenge_id: string;
  video_entrega: string | null;
  notas_piloto?: string | null;
  estado: string;
  score_limpieza: number;
  score_flow: number;
  score_precision: number;
  bonus_execution: number;
  xp_final: number;
  observaciones: string | null;
  modo?: 'irl' | 'sim';
  created_at: string;
};

type RegulationItem = {
  id: string;
  country_code: string;
  country: string;
  authority: string;
  summary: string;
  tips: string;
  rules_url: string;
  map_url: string;
  map_label: string;
  orden: number;
};

type RegFeedback = {
  id: string;
  pais: string;
  mensaje: string;
  created_at: string;
  pilots?: { nombre_piloto: string };
};

const RANK_SYSTEM_TIERS = [
  {
    name: 'Onyx',
    minXp: 50000,
    maxXp: Infinity,
    rangeText: '50,000 — ∞ XP',
    desc: 'Rango reservado para pilotos excepcionales. Flow absoluto, precisión quirúrgica y control total.',
    color: 'text-fuchsia-400',
    hex: '#d946ef',
    border: 'border-fuchsia-500/60 shadow-[0_0_24px_rgba(217,70,239,0.28)]',
    cardAura:
      'border-fuchsia-500/60 bg-gradient-to-br from-fuchsia-950/45 via-[#091124] to-[#050914] shadow-[0_0_26px_rgba(217,70,239,0.22)]',
    bg: 'from-fuchsia-950/50 via-[#091124] to-[#050914]',
  },
  {
    name: 'Diamond',
    minXp: 28000,
    maxXp: 49999,
    rangeText: '28,000 — 49,999 XP',
    desc: 'Pilotos élite con ejecución extremadamente limpia y dominio avanzado.',
    color: 'text-indigo-400',
    hex: '#818cf8',
    border: 'border-indigo-400/50 shadow-[0_0_20px_rgba(129,140,248,0.24)]',
    cardAura:
      'border-indigo-400/55 bg-gradient-to-br from-indigo-950/45 via-[#091124] to-[#050914] shadow-[0_0_24px_rgba(129,140,248,0.2)]',
    bg: 'from-indigo-950/45 via-[#091124] to-[#050914]',
  },
  {
    name: 'Platinum',
    minXp: 14000,
    maxXp: 27999,
    rangeText: '14,000 — 27,999 XP',
    desc: 'Nivel avanzado de precisión, velocidad y control técnico.',
    color: 'text-cyan-300',
    hex: '#22d3ee',
    border: 'border-cyan-400/50 shadow-[0_0_18px_rgba(34,211,238,0.22)]',
    cardAura:
      'border-cyan-400/55 bg-gradient-to-br from-cyan-950/40 via-[#091124] to-[#050914] shadow-[0_0_22px_rgba(34,211,238,0.18)]',
    bg: 'from-cyan-950/45 via-[#091124] to-[#050914]',
  },
  {
    name: 'Gold',
    minXp: 6000,
    maxXp: 13999,
    rangeText: '6,000 — 13,999 XP',
    desc: 'Mayor dominio del drone, ejecución sólida y flow agresivo.',
    color: 'text-amber-300',
    hex: '#fbbf24',
    border: 'border-amber-400/50 shadow-[0_0_16px_rgba(251,191,36,0.22)]',
    cardAura:
      'border-amber-400/55 bg-gradient-to-br from-amber-950/35 via-[#091124] to-[#050914] shadow-[0_0_22px_rgba(251,191,36,0.18)]',
    bg: 'from-amber-950/40 via-[#091124] to-[#050914]',
  },
  {
    name: 'Silver',
    minXp: 2000,
    maxXp: 5999,
    rangeText: '2,000 — 5,999 XP',
    desc: 'El piloto empieza a conectar líneas con mayor control y consistencia.',
    color: 'text-slate-200',
    hex: '#cbd5e1',
    border: 'border-slate-400/40',
    cardAura:
      'border-slate-400/40 bg-gradient-to-br from-slate-800/35 via-[#091124] to-[#050914] shadow-[0_0_16px_rgba(148,163,184,0.12)]',
    bg: 'from-slate-800/40 via-[#091124] to-[#050914]',
  },
  {
    name: 'Bronze',
    minXp: 0,
    maxXp: 1999,
    rangeText: '0 — 1,999 XP',
    desc: 'Primeros vuelos. Control básico y adaptación al freestyle.',
    color: 'text-amber-500',
    hex: '#d97706',
    border: 'border-amber-700/40',
    cardAura:
      'border-amber-700/45 bg-gradient-to-br from-amber-950/25 via-[#091124] to-[#050914]',
    bg: 'from-amber-950/25 via-[#091124] to-[#050914]',
  },
];

function getRankInfoFromXp(xp: number) {
  const found =
    RANK_SYSTEM_TIERS.find((r) => xp >= r.minXp && xp <= r.maxXp) ||
    RANK_SYSTEM_TIERS[RANK_SYSTEM_TIERS.length - 1];
  const higherTiers = [...RANK_SYSTEM_TIERS].reverse();
  const nextTier = higherTiers.find((r) => r.minXp > xp);
  const nextXp = nextTier ? nextTier.minXp : 50000;
  return {
    name: found.name,
    hex: found.hex,
    cardAura: found.cardAura,
    nextXp,
  };
}

function getEffectiveChallengeXp(ch: Challenge): number {
  const raw = (ch.xp_base || 0) + (ch.bonus_xp || 0);
  return ch.featured ? Math.round(raw * 1.25) : raw;
}

const WORKSHOP_TOOLS = [
  {
    category: 'Controladoras de Vuelo & ESC (Web Configurators)',
    items: [
      {
        name: 'Betaflight Configurator App',
        shortCode: 'BF 4.5+',
        tag: 'Controladora de Vuelo · WebSerial',
        desc: 'Configura PIDs, rates, puertos UART, OSD y actualiza firmware directamente desde Chrome/Edge sin instalar nada.',
        url: 'https://app.betaflight.com/',
        gradient: 'from-amber-500/25 via-yellow-500/10 to-[#050914]',
        accent: 'border-amber-400/40 text-amber-300',
        badge: 'Oficial Web App',
        iconType: 'fc',
      },
      {
        name: 'AM32 Configurator',
        shortCode: 'AM32 32-BIT',
        tag: 'ESCs 32-Bit · Sine Startup & Variable PWM',
        desc: 'Configura y actualiza los nuevos variadores ESC de 32 bits (AM32) directamente desde el navegador.',
        url: 'https://am32.ca/configurator',
        gradient: 'from-red-500/25 via-rose-500/10 to-[#050914]',
        accent: 'border-red-400/40 text-red-300',
        badge: 'AM32 Web App',
        iconType: 'fc',
      },
      {
        name: 'ESC Configurator (Bluejay / BLHeli_S)',
        shortCode: 'BLUEJAY RPM',
        tag: 'Variadores ESC 8-Bit · Motor Direction & RPM Filter',
        desc: 'Flashea Bluejay para habilitar RPM Filtering bidireccional, invierte giro de motores y configura melodías.',
        url: 'https://esc-configurator.com/',
        gradient: 'from-cyan-500/25 via-sky-500/10 to-[#050914]',
        accent: 'border-cyan-400/40 text-cyan-300',
        badge: 'Web Flasher',
        iconType: 'fc',
      },
      {
        name: 'INAV Configurator',
        shortCode: 'INAV NAV',
        tag: 'Long Range · GPS & Waypoints',
        desc: 'Firmware especializado para alas fijas, quads de largo alcance, Return-to-Home avanzado y misiones autónomas.',
        url: 'https://github.com/iNavFlight/inav-configurator/releases',
        gradient: 'from-emerald-500/25 via-[#00FF88]/10 to-[#050914]',
        accent: 'border-[#00FF88]/40 text-[#00FF88]',
        badge: 'GPS & Waypoints',
        iconType: 'fc',
      },
    ],
  },
  {
    category: 'Radio Control & Enlace RC',
    items: [
      {
        name: 'ExpressLRS Web Flasher',
        shortCode: 'ELRS 2.4 / 900',
        tag: 'Receptores & Módulos TX 2.4GHz / 900MHz',
        desc: 'Compila y flashea tus receptores RX y módulos TX por WiFi o USB con tu Binding Phrase sin instalar configuradores.',
        url: 'https://expresslrs.github.io/web-flasher/',
        gradient: 'from-violet-500/25 via-purple-500/10 to-[#050914]',
        accent: 'border-violet-400/40 text-violet-300',
        badge: 'ELRS Web Flasher',
        iconType: 'radio',
      },
      {
        name: 'EdgeTX Buddy',
        shortCode: 'EDGETX OS',
        tag: 'Emisoras · RadioMaster / Jumper / TBS',
        desc: 'Actualiza firmware de tu emisora EdgeTX, descarga paquetes de voz en español y respalda tu tarjeta SD desde el navegador.',
        url: 'https://buddy.edgetx.org/',
        gradient: 'from-rose-500/25 via-pink-500/10 to-[#050914]',
        accent: 'border-rose-400/40 text-rose-300',
        badge: 'Oficial EdgeTX',
        iconType: 'radio',
      },
      {
        name: 'TBS Agent Web',
        shortCode: 'CRSF / TRACER',
        tag: 'Crossfire & Tracer',
        desc: 'Gestiona y actualiza receptores TBS Crossfire, Tracer y radios Tango 2 / Mambo vía USB.',
        url: 'https://www.team-blacksheep.com/products/prod:agentx',
        gradient: 'from-sky-500/25 via-blue-500/10 to-[#050914]',
        accent: 'border-sky-400/40 text-sky-300',
        badge: 'Team BlackSheep',
        iconType: 'radio',
      },
    ],
  },
  {
    category: 'Sistemas de Video Digital HD (VTX & Goggles)',
    items: [
      {
        name: 'DJI Assistant 2 (Consumer Drones Series)',
        shortCode: 'DJI O3 / O4',
        tag: 'DJI O3 / O4 Air Unit · Goggles 2 / Integra / 3',
        desc: 'Software oficial para activar y actualizar unidades aéreas DJI O3, O4 Pro, Avata 2 y gafas DJI Goggles.',
        url: 'https://www.dji.com/downloads/softwares/dji-assistant-2-consumer-drones-series',
        gradient: 'from-sky-500/25 via-cyan-500/10 to-[#050914]',
        accent: 'border-sky-400/40 text-sky-300',
        badge: 'DJI Oficial',
        iconType: 'vtx',
      },
      {
        name: 'Walksnail Avatar Firmware',
        shortCode: 'AVATAR HD',
        tag: 'Caddx / Walksnail VTX & Goggles X',
        desc: 'Descarga los últimos firmwares .img para VTX Avatar HD, Moonlight 4K y gafas Walksnail Goggles X.',
        url: 'https://caddxfpv.com/pages/download-center',
        gradient: 'from-[#00FF88]/25 via-teal-500/10 to-[#050914]',
        accent: 'border-[#00FF88]/40 text-[#00FF88]',
        badge: 'Caddx FPV',
        iconType: 'vtx',
      },
      {
        name: 'HDZero Firmware & Tools',
        shortCode: 'HDZERO 90FPS',
        tag: 'Video Digital Baja Latencia · Racing',
        desc: 'Actualizaciones para VTX Freestyle V2, Whoop Lite y HDZero Goggles.',
        url: 'https://www.hd-zero.com/document',
        gradient: 'from-indigo-500/25 via-purple-500/10 to-[#050914]',
        accent: 'border-indigo-400/40 text-indigo-300',
        badge: 'HDZero Oficial',
        iconType: 'vtx',
      },
    ],
  },
];

const SIMULATORS_LIST = [
  {
    name: 'FPV Logic',
    focus: 'Física Moderna & Escenarios Técnicos',
    desc: 'Simulador con respuesta muy natural en propwash y caídas invertidas para pulir líneas técnicas de freestyle.',
    platform: 'Steam (PC)',
    url: 'https://store.steampowered.com/app/2365690/FPV_Logic/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2365690/capsule_616x353.jpg',
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2365690/header.jpg',
    ],
    previewYtId: '4uL4Q8K9kM0',
    accent: 'border-[#00FF88]/45 text-[#00FF88]',
  },
  {
    name: 'Uncrashed: FPV Drone Simulator',
    focus: 'Bando, Urbano & Gráficos Realistas',
    desc: 'Excelente para practicar vuelos de proximidad en edificios abandonados, parques y chases de autos.',
    platform: 'Steam (PC)',
    url: 'https://store.steampowered.com/app/1682970/Uncrashed__FPV_Drone_Simulator/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1682970/header.jpg',
    ],
    previewYtId: 'k7q1qM0w4T0',
    accent: 'border-cyan-400/45 text-cyan-300',
  },
  {
    name: 'Velocidrone FPV Racing Simulator',
    focus: 'Física de Competición & Whoops',
    desc: 'Considerado por pilotos pro como la física más fiel a un quad 5" real y Tiny Whoops en interiores.',
    platform: 'Descarga Oficial (PC / Mac / Linux)',
    url: 'https://www.velocidrone.com/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1278060/header.jpg',
    ],
    previewYtId: 'L60F0yN-X8Q',
    accent: 'border-violet-400/45 text-violet-300',
  },
  {
    name: 'Liftoff: FPV Drone Racing',
    focus: 'Freestyle & Racing · Física muy equilibrada',
    desc: 'El estándar para practicar todos los trucos del catálogo ranked (Powerloop, Rubik’s Cube, Matty Flip) con soporte para radios USB.',
    platform: 'Steam (PC / Mac)',
    url: 'https://store.steampowered.com/app/410340/Liftoff_FPV_Drone_Racing/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/410340/header.jpg',
    ],
    previewYtId: 'L60F0yN-X8Q',
    accent: 'border-sky-400/45 text-sky-300',
  },
  {
    name: 'TRYP FPV: The Drone Racer Simulator',
    focus: 'Cinemático, Chase & Long Range',
    desc: 'Mapas gigantes de montaña con autos de drift, snowboarders y alas delta en movimiento para entrenar tomas cinemáticas reales.',
    platform: 'Steam (PC)',
    url: 'https://store.steampowered.com/app/1881200/TRYP_FPV__The_Drone_Racer_Simulator/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1881200/header.jpg',
    ],
    previewYtId: 'vI5G-l3K76M',
    accent: 'border-amber-400/45 text-amber-300',
  },
  {
    name: 'FPV Labs - Drone Simulator',
    focus: 'Entrenamiento Técnico, Whoops & Física Ajustable',
    desc: 'Simulador ideal para probar tunes, volar Tiny Whoops o quads de 5" con audio en vivo y escenarios de práctica.',
    platform: 'Steam (PC)',
    url: 'https://store.steampowered.com/app/4038160/FPV_Labs_Drone_Simulator/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/4038160/capsule_616x353.jpg',
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/4038160/header.jpg',
    ],
    previewYtId: '4uL4Q8K9kM0',
    accent: 'border-emerald-400/45 text-emerald-300',
  },
  {
    name: 'Ukrainian Fight Drone Simulator (UFDS)',
    focus: 'Vuelo Táctico, Carga & Precisión Extrema',
    desc: 'Simulador especializado en maniobras tácticas de alta precisión, navegación sin GPS y control fino bajo presión.',
    platform: 'Steam (PC)',
    url: 'https://store.steampowered.com/app/2862860/Ukrainian_Fight_Drone_Simulator_UFDS_FPV_drone_simulator/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2862860/header.jpg',
    ],
    previewYtId: 'k7q1qM0w4T0',
    accent: 'border-yellow-400/45 text-yellow-300',
  },
  {
    name: 'The DRL Simulator',
    focus: 'Ligas Oficiales & Circuitos Nocturnos',
    desc: 'Entrena en los circuitos oficiales de la Drone Racing League con físicas consistentes y modo multijugador.',
    platform: 'Steam (PC / Mac)',
    url: 'https://store.steampowered.com/app/641780/The_Drone_Racing_League_Simulator/',
    covers: [
      'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/641780/header.jpg',
    ],
    previewYtId: 'L60F0yN-X8Q',
    accent: 'border-indigo-400/45 text-indigo-300',
  },
];

const TIER_STYLES: Record<string, string> = {
  Bronze: 'border-amber-700/50 bg-amber-950/35 text-amber-400',
  Silver: 'border-slate-400/50 bg-slate-800/40 text-slate-200',
  Gold: 'border-yellow-400/50 bg-yellow-950/35 text-yellow-300',
  Platinum: 'border-cyan-400/50 bg-cyan-950/35 text-cyan-300',
  Diamond: 'border-indigo-400/50 bg-indigo-950/35 text-indigo-300',
  Onyx: 'border-fuchsia-500/60 bg-fuchsia-950/45 text-fuchsia-300 shadow-[0_0_20px_rgba(217,70,239,0.25)]',
};

function SimulatorCoverImage({ covers, name }: { covers: string[]; name: string }) {
  const [idx, setIdx] = useState(0);
  if (idx >= covers.length) {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0d1f45] via-[#091124] to-[#04241b] p-4 text-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #00FF88 1px, transparent 1px), linear-gradient(to bottom, #00FF88 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00FF88]/50 bg-[#050914]/90 shadow-[0_0_20px_rgba(0,255,136,0.25)]">
          <Gamepad2 className="h-6 w-6 text-[#00FF88]" />
        </div>
        <span className="relative mt-2.5 text-xs font-black uppercase tracking-wider text-white">
          {name}
        </span>
      </div>
    );
  }
  return (
    <img
      src={covers[idx]}
      alt={name}
      onError={() => setIdx((prev) => prev + 1)}
      className="h-full w-full object-cover opacity-95 transition duration-500 group-hover:scale-105"
    />
  );
}

function getYoutubeThumbnail(url: string | null): string | null {
  if (!url) return null;
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return ytMatch && ytMatch[1] ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg` : null;
}

function CleanVideoCardPreview({
  url,
  title,
  compact = false,
}: {
  url: string;
  title: string;
  compact?: boolean;
}) {
  const [playingYt, setPlayingYt] = useState(false);

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );

  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    if (playingYt) {
      return (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      );
    }

    return (
      <div
        onClick={() => setPlayingYt(true)}
        className={`group relative w-full cursor-pointer overflow-hidden rounded-xl border border-sky-400/15 bg-[#050914] ${
          compact ? 'h-32' : 'aspect-video'
        }`}
      >
        <img
          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
          alt={title}
          className="h-full w-full object-cover opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/90 via-black/20 to-transparent" />
        <div className="absolute left-2.5 top-2.5 rounded-md bg-red-600/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
          YouTube
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#00FF88] text-[#050914] shadow-2xl transition group-hover:scale-110">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </div>
        </div>
      </div>
    );
  }

  const isInstagram = url.includes('instagram.com');

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-xl border border-sky-400/15 bg-gradient-to-br from-[#0d1936] via-[#091124] to-[#06221c] p-3.5 transition hover:border-[#00FF88]/50 ${
        compact ? 'h-32' : 'aspect-video'
      }`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
            isInstagram
              ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white'
              : 'bg-[#00FF88]/20 text-[#00FF88]'
          }`}
        >
          {isInstagram ? 'Instagram Reel' : 'Clip Externo / Drive'}
        </span>
        <ExternalLink className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-white" />
      </div>

      <div className="my-auto flex flex-col items-center text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition group-hover:scale-110 group-hover:bg-[#00FF88] group-hover:text-[#050914]">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </div>
        {!compact && (
          <>
            <p className="mt-2 line-clamp-1 max-w-[85%] text-xs font-bold text-slate-200">{title}</p>
            <span className="mt-0.5 text-[11px] text-slate-400">Abrir video en reproductor</span>
          </>
        )}
      </div>
    </a>
  );
}

// GENERADOR DE TARJETA OFICIAL 9:16 PRO COMPACTA CON AVATAR PROXY Y REDES (HUD DUAL IRL + SIM)
async function downloadPilotStoryPng(
  pilot: Pilot,
  irlPos: number,
  simPos: number,
  irlDone: number,
  simDone: number,
  topTricks: string[]
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const irlXp = pilot.xp_total || 0;
  const simXp = pilot.xp_sim || 0;
  const irlRank = getRankInfoFromXp(irlXp);
  const simRank = getRankInfoFromXp(simXp);

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };

  // Extraer handle limpio de URLs sociales del piloto
  const extractHandle = (rawUrl?: string | null) => {
    if (!rawUrl || !rawUrl.trim()) return null;
    try {
      const clean = rawUrl.trim().replace(/\/+$/, '');
      const lastPart = clean.split('/').pop() || '';
      if (!lastPart) return null;
      return lastPart.startsWith('@') ? lastPart : `@${lastPart}`;
    } catch {
      return null;
    }
  };

  const pAny = pilot as any;
  const socialTags: string[] = [];
  const igHandle = extractHandle(pAny.instagram_url || pAny.instagram);
  const ytHandle = extractHandle(pAny.youtube_url || pAny.youtube);
  const ttHandle = extractHandle(pAny.tiktok_url || pAny.tiktok);
  const fbHandle = extractHandle(pAny.facebook_url || pAny.facebook);

  if (igHandle) socialTags.push(`IG ${igHandle}`);
  if (ytHandle) socialTags.push(`YT ${ytHandle}`);
  if (ttHandle) socialTags.push(`TT ${ttHandle}`);
  if (fbHandle && socialTags.length < 3) socialTags.push(`FB ${fbHandle}`);

  // 1. Fondo Azul Oscuro Profundo + Grid Táctico
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
  bgGrad.addColorStop(0, '#040812');
  bgGrad.addColorStop(0.5, '#081226');
  bgGrad.addColorStop(1, '#041412');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1920);

  const glow = ctx.createRadialGradient(540, 380, 40, 540, 380, 580);
  glow.addColorStop(0, `${irlRank.hex}30`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1100);

  ctx.strokeStyle = 'rgba(0, 255, 136, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1080; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1920); ctx.stroke();
  }
  for (let y = 0; y <= 1920; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke();
  }

  // 2. Contenedor Principal Compacto HUD
  const cardX = 64, cardY = 160, cardW = 952, cardH = 1600;
  roundRect(cardX, cardY, cardW, cardH, 40);
  ctx.fillStyle = 'rgba(7, 13, 27, 0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Esquinas OSD
  ctx.strokeStyle = '#00FF88';
  ctx.lineWidth = 8;
  const cLen = 52;
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + cLen); ctx.lineTo(cardX, cardY); ctx.lineTo(cardX + cLen, cardY);
  ctx.moveTo(cardX + cardW - cLen, cardY); ctx.lineTo(cardX + cardW, cardY); ctx.lineTo(cardX + cardW, cardY + cLen);
  ctx.moveTo(cardX, cardY + cardH - cLen); ctx.lineTo(cardX, cardY + cardH); ctx.lineTo(cardX + cLen, cardY + cardH);
  ctx.moveTo(cardX + cardW - cLen, cardY + cardH); ctx.lineTo(cardX + cardW, cardY + cardH); ctx.lineTo(cardX + cardW, cardY + cardH - cLen);
  ctx.stroke();

  // 3. Cabecera
  ctx.fillStyle = '#00FF88';
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NEBULA FLY', cardX + 48, cardY + 75);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 20px monospace';
  ctx.fillText('PILOT TELEMETRY PASS // S1', cardX + 48, cardY + 108);

  roundRect(cardX + cardW - 210, cardY + 46, 162, 42, 21);
  ctx.fillStyle = 'rgba(0, 255, 136, 0.12)';
  ctx.fill();
  ctx.strokeStyle = '#00FF88';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#00FF88';
  ctx.font = '800 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('● OSD LIVE', cardX + cardW - 129, cardY + 74);

  // 4. Foto de Perfil Circular (vía Proxy interno para evitar bloqueo CORS de Drive/Discord)
  const avatarX = cardX + 145;
  const avatarY = cardY + 250;
  const avatarR = 92;

  ctx.save();
  ctx.shadowColor = irlRank.hex;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 7, 0, Math.PI * 2);
  ctx.strokeStyle = irlRank.hex;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  ctx.clip();

  let avatarDrawn = false;
  const rawPhotoUrl =
    pAny.foto_url ||
    pAny.avatar_url ||
    pAny.avatar ||
    pAny.imagen_url ||
    pAny.photo_url;

  if (rawPhotoUrl) {
    try {
      const proxyUrl = `/api/avatar?url=${encodeURIComponent(rawPhotoUrl)}`;
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = proxyUrl;
      });

      const scale = Math.max((avatarR * 2) / img.width, (avatarR * 2) / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(img, avatarX - drawW / 2, avatarY - drawH / 2, drawW, drawH);
      avatarDrawn = true;
    } catch {
      avatarDrawn = false;
    }
  }

  if (!avatarDrawn) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
    ctx.fillStyle = '#00FF88';
    ctx.font = '900 68px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initials = (pilot.nombre_piloto || 'NF').slice(0, 2).toUpperCase();
    ctx.fillText(initials, avatarX, avatarY);
  }
  ctx.restore();

  // Identidad + Redes del Piloto
  const infoX = cardX + 275;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (irlPos === 1 && irlXp > 0) {
    roundRect(infoX, cardY + 152, 260, 36, 10);
    ctx.fillStyle = '#00FF88';
    ctx.fill();
    ctx.fillStyle = '#040812';
    ctx.font = '900 19px sans-serif';
    ctx.fillText('👑 #1 LÍDER DE LIGA', infoX + 16, cardY + 177);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px sans-serif';
  ctx.fillText(pilot.nombre_piloto.slice(0, 17), infoX, cardY + 236);

  if (pilot.tag_piloto) {
    ctx.fillStyle = '#00FF88';
    ctx.font = '800 28px monospace';
    ctx.fillText(`@${pilot.tag_piloto}`, infoX, cardY + 278);
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 23px sans-serif';
  ctx.fillText(
    (pilot.estilos_vuelo || pilot.especialidad || 'Freestyle & Cinematic').slice(0, 34),
    infoX,
    cardY + 318
  );

  // Redes sociales del piloto debajo del estilo
  if (socialTags.length > 0) {
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 21px monospace';
    ctx.fillText(socialTags.join('  •  ').slice(0, 42), infoX, cardY + 356);
  }

  // 5. TARJETAS COMPACTAS IRL vs SIM
  const colW = 416;
  const colH = 335;
  const colY = cardY + 410;
  const leftColX = cardX + 48;
  const rightColX = cardX + 488;

  // IRL
  roundRect(leftColX, colY, colW, colH, 26);
  ctx.fillStyle = 'rgba(11, 20, 40, 0.95)';
  ctx.fill();
  ctx.strokeStyle = irlRank.hex;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '800 20px monospace';
  ctx.fillText('🔥 LIGA IRL (CAMPO)', leftColX + 28, colY + 48);

  ctx.fillStyle = irlRank.hex;
  ctx.font = '900 42px sans-serif';
  ctx.fillText(`#${irlPos} · ${irlRank.name.toUpperCase()}`, leftColX + 28, colY + 106);

  ctx.fillStyle = '#00FF88';
  ctx.font = '900 48px sans-serif';
  ctx.fillText(`${irlXp.toLocaleString()} XP`, leftColX + 28, colY + 174);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px monospace';
  ctx.fillText(`${irlDone} / 60 TRUCOS`, leftColX + 28, colY + 222);

  const irlPct = Math.min(1, irlXp / irlRank.nextXp);
  roundRect(leftColX + 28, colY + 252, colW - 56, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  roundRect(leftColX + 28, colY + 252, Math.max(18, Math.round((colW - 56) * irlPct)), 16, 8);
  ctx.fillStyle = irlRank.hex;
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px monospace';
  ctx.fillText(`META: ${irlRank.nextXp.toLocaleString()} XP`, leftColX + 28, colY + 300);

  // SIM
  roundRect(rightColX, colY, colW, colH, 26);
  ctx.fillStyle = 'rgba(11, 20, 40, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 20px monospace';
  ctx.fillText('🎮 LIGA SIMULADOR', rightColX + 28, colY + 48);

  ctx.fillStyle = simRank.hex;
  ctx.font = '900 42px sans-serif';
  ctx.fillText(`#${simPos} · ${simRank.name.toUpperCase()}`, rightColX + 28, colY + 106);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 48px sans-serif';
  ctx.fillText(`${simXp.toLocaleString()} XP`, rightColX + 28, colY + 174);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px monospace';
  ctx.fillText(`${simDone} / 60 TRUCOS`, rightColX + 28, colY + 222);

  const simPct = Math.min(1, simXp / simRank.nextXp);
  roundRect(rightColX + 28, colY + 252, colW - 56, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  roundRect(rightColX + 28, colY + 252, Math.max(18, Math.round((colW - 56) * simPct)), 16, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px monospace';
  ctx.fillText(`META: ${simRank.nextXp.toLocaleString()} XP`, rightColX + 28, colY + 300);

  // 6. FLOTA & GEAR
  const fleetY = cardY + 785;
  roundRect(leftColX, fleetY, cardW - 96, 205, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#00FF88';
  ctx.font = '800 21px monospace';
  ctx.fillText('🚁 FLOTA & GEAR PRINCIPAL', leftColX + 32, fleetY + 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px sans-serif';
  ctx.fillText((pilot.drone_principal || '5" Freestyle Custom').slice(0, 38), leftColX + 32, fleetY + 100);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(
    (pilot.gear_setup || 'Goggles Digital / ELRS 2.4GHz').slice(0, 48),
    leftColX + 32,
    fleetY + 150
  );

  // 7. TRUCOS DOMINADOS
  const tricksY = cardY + 1025;
  roundRect(leftColX, tricksY, cardW - 96, 330, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#00FF88';
  ctx.font = '800 21px monospace';
  ctx.fillText('⚡ TRUCOS DOMINADOS DESTACADOS', leftColX + 32, tricksY + 50);

  const listToDraw =
    topTricks.length > 0 ? topTricks.slice(0, 4) : ['En entrenamiento activo · Temporada 1'];
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 27px sans-serif';
  listToDraw.forEach((t, i) => {
    ctx.fillText(`✓ ${t.slice(0, 42)}`, leftColX + 32, tricksY + 106 + i * 52);
  });

  // 8. Footer
  ctx.fillStyle = '#00FF88';
  ctx.font = '900 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('IG: @nebulafly.fpv', leftColX, cardY + cardH - 55);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 21px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('RANKING OFICIAL · ÚNETE A LA LIGA', cardX + cardW - 48, cardY + cardH - 55);

  const link = document.createElement('a');
  link.download = `NebulaFly_${pilot.tag_piloto || pilot.nombre_piloto}_Card.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function NebulaFlyHome() {
  const [mode, setMode] = useState<
    | 'freestyle'
    | 'cinematic'
    | 'spots'
    | 'weather'
    | 'community'
    | 'regulations'
    | 'workshop'
    | 'simulators'
    | 'tools'
  >('freestyle');
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [leagueMode, setLeagueMode] = useState<'irl' | 'sim'>('irl');
  const [activeTab, setActiveTab] = useState<
    'ranking' | 'challenges' | 'ranks_info' | 'admin'
  >('ranking');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [highlightedChallengeId, setHighlightedChallengeId] = useState<string | null>(null);
  const [videoSort, setVideoSort] = useState<'popular' | 'recent'>('popular');

  const [pilotSearch, setPilotSearch] = useState<string>('');
  const [pilotRankFilter, setPilotRankFilter] = useState<string>('ALL');
  const [hoveredSimName, setHoveredSimName] = useState<string | null>(null);

  const [regulations, setRegulations] = useState<RegulationItem[]>([]);
  const [selectedCountryReg, setSelectedCountryReg] = useState<string>('México');
  const [regSuggestion, setRegSuggestion] = useState<string>('');
  const [sendingRegTip, setSendingRegTip] = useState(false);
  const [editingReg, setEditingReg] = useState<RegulationItem | null>(null);

  const [pilots, setPilots] = useState<Pilot[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [spots, setSpots] = useState<SpotItem[]>([]);
  const [spotComments, setSpotComments] = useState<SpotComment[]>([]);
  const [favoriteSpotIds, setFavoriteSpotIds] = useState<string[]>([]);
  const [videoPosts, setVideoPosts] = useState<VideoPost[]>([]);
  const [myLikedPostIds, setMyLikedPostIds] = useState<string[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [regFeedbacks, setRegFeedbacks] = useState<RegFeedback[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentPilot, setCurrentPilot] = useState<Pilot | null>(null);
  const [inspectedPilot, setInspectedPilot] = useState<Pilot | null>(null);
  const [profileLeagueView, setProfileLeagueView] = useState<'irl' | 'sim'>('irl');
  const [profileDetailTab, setProfileDetailTab] = useState<
    'completed' | 'pending_catalog' | 'in_review' | 'spots' | 'favorites' | 'videos'
  >('completed');

  // Edición de Perfil
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editStyles, setEditStyles] = useState('');
  const [editDrones, setEditDrones] = useState('');
  const [editGear, setEditGear] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [editInsta, setEditInsta] = useState('');
  const [editYoutube, setEditYoutube] = useState('');
  const [editTiktok, setEditTiktok] = useState('');
  const [editFacebook, setEditFacebook] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Admin: Validación en campo + Editor / Creador de Trucos
  const [fieldPilotId, setFieldPilotId] = useState<string>('');
  const [fieldSearch, setFieldSearch] = useState<string>('');
  const [togglingFieldTrick, setTogglingFieldTrick] = useState<string | null>(null);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [isCreatingChallenge, setIsCreatingChallenge] = useState(false);
  const [savingChallenge, setSavingChallenge] = useState(false);

  // Auth Modal
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [showUpdatePasswordModal, setShowUpdatePasswordModal] = useState(false);
  const [authLang, setAuthLang] = useState<Lang>('es');
  const authText = DICT[authLang].auth;
  const [recoveringPilot, setRecoveringPilot] = useState(false);
  const [claimCode, setClaimCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [generatingCode, setGeneratingCode] = useState(false);
  const [profileRequired, setProfileRequired] = useState(false);
  const [newPilotName, setNewPilotName] = useState('');
  const [newPilotTag, setNewPilotTag] = useState('');
  const [newPilotDrone, setNewPilotDrone] = useState('');
  const [newPilotInsta, setNewPilotInsta] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Modal Entregar Reto
  const [submitChallenge, setSubmitChallenge] = useState<Challenge | null>(null);
  const [clipUrl, setClipUrl] = useState('');
  const [clipNotes, setClipNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Mapa, Spots y Clima por Spot
  const [mapCenter, setMapCenter] = useState<[number, number]>([19.2725, -99.4614]);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [weatherTargetCoords, setWeatherTargetCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [weatherTargetLabel, setWeatherTargetLabel] = useState<string>('');
  const [activeSpot, setActiveSpot] = useState<SpotItem | null>(null);
  const [newComment, setNewComment] = useState('');
  const [spotCountryFilter, setSpotCountryFilter] = useState<string>('ALL');
  const [spotSearchFilter, setSpotSearchFilter] = useState<string>('');
  const [onlyFavoriteSpots, setOnlyFavoriteSpots] = useState<boolean>(false);

  // Modal Crear / Editar Spot
  const [showSpotModal, setShowSpotModal] = useState(false);
  const [editingSpotId, setEditingSpotId] = useState<string | null>(null);
  const [spotName, setSpotName] = useState('');
  const [spotCountry, setSpotCountry] = useState('México');
  const [spotCity, setSpotCity] = useState('Estado de México');
  const [spotMunicipio, setSpotMunicipio] = useState('Ocoyoacac');
  const [spotType, setSpotType] = useState('Freestyle / Bando');
  const [spotRisk, setSpotRisk] = useState('Medio');
  const [spotAccess, setSpotAccess] = useState('Libre / Público');
  const [spotRf, setSpotRf] = useState('Limpia (Baja)');
  const [spotSchedule, setSpotSchedule] = useState('Cualquier hora');
  const [spotDesc, setSpotDesc] = useState('');

  // Modal Nuevo Video
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoSectionType, setVideoSectionType] = useState<'cinematic' | 'comunidad'>('cinematic');
  const [cineTitle, setCineTitle] = useState('');
  const [cineUrl, setCineUrl] = useState('');
  const [cineCat, setCineCat] = useState('Montaña & Naturaleza');
  const [cineDrone, setCineDrone] = useState('5" Freestyle');
  const [cineSpot, setCineSpot] = useState('');

  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [adminBonus, setAdminBonus] = useState<Record<string, number>>({});

  const loadAllData = useCallback(async () => {
    setLoading(true);
    const [
      pilotsRes,
      challengesRes,
      spotsRes,
      commentsRes,
      cineRes,
      subsRes,
      regsRes,
      regFbRes,
      sessionRes,
    ] = await Promise.all([
      supabase.from('pilots').select('*').eq('activo', true).order('xp_total', { ascending: false }),
      supabase.from('challenges').select('*').order('id', { ascending: true }),
      supabase.from('spots').select('*').order('created_at', { ascending: false }),
      supabase
        .from('spot_comments')
        .select('*, pilots(nombre_piloto)')
        .order('created_at', { ascending: true }),
      supabase
        .from('cinematic_posts')
        .select('*, pilots(nombre_piloto, foto_url)')
        .order('created_at', { ascending: false }),
      supabase.from('submissions').select('*').order('created_at', { ascending: false }),
      supabase.from('regulations').select('*').order('orden', { ascending: true }),
      supabase
        .from('regulation_feedback')
        .select('*, pilots(nombre_piloto)')
        .order('created_at', { ascending: false }),
      supabase.auth.getSession(),
    ]);

    const loadedPilots = pilotsRes.data || [];
    setPilots(loadedPilots);
    if (loadedPilots.length > 0 && !fieldPilotId) {
      setFieldPilotId(loadedPilots[0].id);
    }
    if (challengesRes.data) setChallenges(challengesRes.data);
    if (spotsRes.data) setSpots(spotsRes.data);
    if (commentsRes.data) setSpotComments(commentsRes.data);
    if (cineRes.data) setVideoPosts(cineRes.data);
    if (subsRes.data) setSubmissions(subsRes.data);
    if (regsRes.data) setRegulations(regsRes.data);
    if (regFbRes.data) setRegFeedbacks(regFbRes.data);

    const user = sessionRes.data.session?.user || null;
    setCurrentUser(user);
    if (user) {
      const matched = loadedPilots.find((p) => p.auth_user_id === user.id) || null;
      setCurrentPilot(matched);
      setProfileRequired(!matched && !pilotsRes.error);
      if (!matched && !pilotsRes.error) setShowAuthModal(true);
      if (matched) {
        const [likesRes, favsRes] = await Promise.all([
          supabase.from('post_likes').select('post_id').eq('pilot_id', matched.id),
          supabase.from('spot_favorites').select('spot_id').eq('pilot_id', matched.id),
        ]);
        setMyLikedPostIds((likesRes.data || []).map((l) => l.post_id));
        setFavoriteSpotIds((favsRes.data || []).map((f) => f.spot_id));
      }
    } else {
      setCurrentPilot(null);
      setProfileRequired(false);
      setMyLikedPostIds([]);
      setFavoriteSpotIds([]);
    }
    setLoading(false);
  }, [fieldPilotId]);

  useEffect(() => {
    loadAllData();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setShowUpdatePasswordModal(true);
      }
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadAllData]);

  const openPilotDashboard = (pilot: Pilot) => {
    setInspectedPilot(pilot);
    setProfileLeagueView(leagueMode);
    setIsEditingProfile(false);
    setProfileDetailTab('completed');
    setEditName(pilot.nombre_piloto);
    setEditTag(pilot.tag_piloto || '');
    setEditBio(pilot.bio || '');
    setEditStyles(pilot.estilos_vuelo || pilot.especialidad || '');
    setEditDrones(pilot.drone_principal || '');
    setEditGear(pilot.gear_setup || '');
    setEditPhoto(pilot.foto_url || '');
    setEditInsta(pilot.instagram || '');
    setEditYoutube(pilot.youtube || '');
    setEditTiktok(pilot.tiktok || '');
    setEditFacebook(pilot.facebook || '');
    setEditWebsite(pilot.website || '');
  };

  const handleJumpToChallengeFromProfile = (challengeId: string, targetModo: 'irl' | 'sim') => {
    setInspectedPilot(null);
    setMode('freestyle');
    setLeagueMode(targetModo);
    setActiveTab('challenges');
    setTierFilter('ALL');
    setHighlightedChallengeId(challengeId);
    setTimeout(() => {
      const el = document.getElementById(`challenge-${challengeId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPilot || !inspectedPilot || currentPilot.id !== inspectedPilot.id) return;
    setSavingProfile(true);
    const updatedFields = {
      nombre_piloto: editName.trim() || currentPilot.nombre_piloto,
      tag_piloto: editTag.trim() || null,
      bio: editBio.trim() || null,
      estilos_vuelo: editStyles.trim(),
      especialidad: editStyles.trim(),
      drone_principal: editDrones.trim(),
      gear_setup: editGear.trim() || null,
      foto_url: editPhoto.trim() || null,
      instagram: editInsta.trim() || null,
      youtube: editYoutube.trim() || null,
      tiktok: editTiktok.trim() || null,
      facebook: editFacebook.trim() || null,
      website: editWebsite.trim() || null,
    };

    const { error } = await supabase
      .from('pilots')
      .update(updatedFields)
      .eq('id', currentPilot.id);

    setSavingProfile(false);
    if (error) {
      alert('Error al guardar perfil: ' + error.message);
    } else {
      setIsEditingProfile(false);
      await loadAllData();
      setInspectedPilot((prev) => (prev ? { ...prev, ...updatedFields } : null));
    }
  };

  // VALIDACIÓN EN CAMPO / SIMULADOR POR ADMIN
  const handleToggleFieldValidation = async (targetPilot: Pilot, ch: Challenge) => {
    if (currentPilot?.role !== 'admin') return;
    setTogglingFieldTrick(ch.id);

    const existingSub = submissions.find(
      (s) => s.pilot_id === targetPilot.id && s.challenge_id === ch.id
    );

    if (existingSub && existingSub.estado === 'aprobado') {
      const { error } = await supabase.from('submissions').delete().eq('id', existingSub.id);
      if (error) alert('Error al quitar validación: ' + error.message);
    } else {
      const effectiveXp = getEffectiveChallengeXp(ch);
      const { error } = await supabase.from('submissions').upsert(
        {
          pilot_id: targetPilot.id,
          challenge_id: ch.id,
          temporada: 'Season 1',
          modo: ch.modo || leagueMode,
          estado: 'aprobado',
          xp_final: effectiveXp,
          observaciones: `Validado por ${currentPilot.nombre_piloto}`,
        },
        { onConflict: 'pilot_id,challenge_id' }
      );
      if (error) alert('Error al validar reto: ' + error.message);
    }

    setTogglingFieldTrick(null);
    await loadAllData();
  };

  // EDITOR / CREADOR DE TRUCOS EN ADMIN
  const openCreateNewChallenge = () => {
    const prefix = leagueMode === 'irl' ? 'R' : 'S';
    const nextNum = String(modeChallenges.length + 1).padStart(3, '0');
    setIsCreatingChallenge(true);
    setEditingChallenge({
      id: `${prefix}${nextNum}`,
      nivel: '1',
      tier_objetivo: 'Bronze',
      truco: '',
      descripcion: '',
      video_referencia: '',
      tipo: 'Freestyle',
      xp_base: 300,
      bonus_xp: 0,
      xp_superior: 0,
      drive_entrega: null,
      boss_challenge: false,
      featured: false,
      dificultad_visual: '★☆☆',
      modo: leagueMode,
    });
  };

  const handleSaveChallengeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChallenge) return;
    setSavingChallenge(true);

    if (isCreatingChallenge) {
      const { error } = await supabase.from('challenges').insert({
        id: editingChallenge.id.trim().toUpperCase(),
        nivel: editingChallenge.nivel || '1',
        tier_objetivo: editingChallenge.tier_objetivo,
        truco: editingChallenge.truco.trim(),
        descripcion: editingChallenge.descripcion.trim(),
        video_referencia: editingChallenge.video_referencia?.trim() || null,
        tipo: editingChallenge.tipo || 'Freestyle',
        xp_base: Number(editingChallenge.xp_base) || 0,
        bonus_xp: Number(editingChallenge.bonus_xp) || 0,
        xp_superior: Number(editingChallenge.xp_base) || 0,
        boss_challenge: Boolean(editingChallenge.boss_challenge),
        featured: Boolean(editingChallenge.featured),
        dificultad_visual: editingChallenge.dificultad_visual || '★★☆',
        modo: leagueMode,
      });
      setSavingChallenge(false);
      if (error) {
        alert('Error al crear truco: ' + error.message);
      } else {
        setEditingChallenge(null);
        setIsCreatingChallenge(false);
        await loadAllData();
      }
    } else {
      const { error } = await supabase
        .from('challenges')
        .update({
          truco: editingChallenge.truco.trim(),
          descripcion: editingChallenge.descripcion.trim(),
          tier_objetivo: editingChallenge.tier_objetivo,
          xp_base: Number(editingChallenge.xp_base) || 0,
          bonus_xp: Number(editingChallenge.bonus_xp) || 0,
          featured: Boolean(editingChallenge.featured),
          video_referencia: editingChallenge.video_referencia?.trim() || null,
        })
        .eq('id', editingChallenge.id);

      setSavingChallenge(false);
      if (error) {
        alert('Error al guardar cambios del truco: ' + error.message);
      } else {
        setEditingChallenge(null);
        await loadAllData();
      }
    }
  };

  const handleToggleAdminRole = async (targetPilot: Pilot) => {
    if (targetPilot.legacy_id === 'P001') {
      alert('El Admin Principal no puede ser removido.');
      return;
    }
    const nextRole = targetPilot.role === 'admin' ? 'pilot' : 'admin';
    const { error } = await supabase
      .from('pilots')
      .update({ role: nextRole })
      .eq('id', targetPilot.id);

    if (error) {
      alert('Error al cambiar rol: ' + error.message);
    } else {
      await loadAllData();
    }
  };

  const handleSaveRegulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg) return;
    const { error } = await supabase
      .from('regulations')
      .update({
        authority: editingReg.authority,
        summary: editingReg.summary,
        tips: editingReg.tips,
        rules_url: editingReg.rules_url,
        map_url: editingReg.map_url,
        map_label: editingReg.map_label,
        updated_at: new Date().toISOString(),
      })
      .eq('id', editingReg.id);

    if (error) {
      alert('Error al actualizar normatividad: ' + error.message);
    } else {
      setEditingReg(null);
      await loadAllData();
      alert('Normatividad actualizada.');
    }
  };

  const handleToggleFavoriteSpot = async (spotId: string) => {
    if (!currentPilot) {
      setShowAuthModal(true);
      return;
    }
    const exists = favoriteSpotIds.includes(spotId);
    if (exists) {
      await supabase
        .from('spot_favorites')
        .delete()
        .eq('pilot_id', currentPilot.id)
        .eq('spot_id', spotId);
      setFavoriteSpotIds((prev) => prev.filter((id) => id !== spotId));
    } else {
      await supabase.from('spot_favorites').insert({
        pilot_id: currentPilot.id,
        spot_id: spotId,
      });
      setFavoriteSpotIds((prev) => [...prev, spotId]);
    }
  };

  const handleSendRegSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPilot) {
      setShowAuthModal(true);
      return;
    }
    if (!regSuggestion.trim()) return;
    setSendingRegTip(true);
    const { error } = await supabase.from('regulation_feedback').insert({
      pilot_id: currentPilot.id,
      pais: selectedCountryReg,
      mensaje: regSuggestion.trim(),
    });
    setSendingRegTip(false);
    if (error) {
      alert('Error al enviar comentario: ' + error.message);
    } else {
      setRegSuggestion('');
      await loadAllData();
      alert('¡Reporte enviado al Admin! Gracias por mantener actualizada la normatividad.');
    }
  };

  const handleDeleteRegFeedback = async (id: string) => {
    await supabase.from('regulation_feedback').delete().eq('id', id);
    await loadAllData();
  };

  const handleToggleLike = async (postId: string) => {
    if (!currentPilot) {
      setShowAuthModal(true);
      return;
    }
    const { error } = await supabase.rpc('toggle_post_like', {
      p_post_id: postId,
      p_pilot_id: currentPilot.id,
    });
    if (!error) {
      await loadAllData();
    }
  };

  const handleModerateVideo = async (postId: string, action: 'aprobado' | 'eliminar') => {
    if (action === 'eliminar') {
      if (!confirm('¿Seguro que deseas eliminar esta publicación de forma permanente?')) return;
      await supabase.from('cinematic_posts').delete().eq('id', postId);
    } else {
      await supabase.from('cinematic_posts').update({ estado: 'aprobado' }).eq('id', postId);
    }
    await loadAllData();
  };

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      alert('Tu navegador no soporta geolocalización.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setMapCenter([lat, lng]);
        setSelectedCoords({ lat, lng });
      },
      () => {
        alert('No se pudo obtener tu ubicación. Revisa los permisos de ubicación en el navegador.');
      }
    );
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);
    try {
      if (profileRequired) {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) throw new Error('Authentication required');
        const result = recoveringPilot
          ? await supabase.rpc('redeem_pilot_claim_code', { p_code: claimCode.trim() })
          : await supabase.rpc('claim_or_create_pilot', {
              p_legacy_id: 'NEW', p_nombre_piloto: newPilotName.trim(),
              p_drone_principal: newPilotDrone, p_especialidad: 'Freestyle & Cinematic',
              p_instagram: newPilotInsta,
            });
        if (result.error) throw result.error;
        setClaimCode('');
        if (!recoveringPilot && newPilotTag.trim()) {
          const { error } = await supabase.from('pilots').update({ tag_piloto: newPilotTag.trim() }).eq('auth_user_id', user.id);
          if (error) alert(authText.tagFailure);
        }
        setShowAuthModal(false);
        await loadAllData();
        return;
      }
      if (authTab === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setAuthSuccess(authText.emailSent);
        return;
      }
      const { data, error } = authTab === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
      if (error) throw error;
      setPassword('');
      if (!data.session) { setAuthSuccess(authText.emailConfirm); return; }
      setShowAuthModal(false);
      await loadAllData();
    } catch {
      setAuthError(authText.failure);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGenerateClaimCode = async (pilot: Pilot) => {
    if (generatingCode || currentPilot?.role !== 'admin' || pilot.auth_user_id || pilot.role !== 'pilot') return;
    setGeneratingCode(true);
    setGeneratedCode('');
    try {
      const { data, error } = await supabase.rpc('generate_pilot_claim_code', { p_pilot_id: pilot.id });
      if (error || typeof data !== 'string') throw new Error('Code unavailable');
      setGeneratedCode(data);
    } catch { alert(authText.failure); }
    finally { setGeneratingCode(false); }
  };

  const handleConfirmNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: newPasswordInput });
    if (error) {
      alert('Error al actualizar contraseña: ' + error.message);
    } else {
      setShowUpdatePasswordModal(false);
      setNewPasswordInput('');
      alert('¡Contraseña actualizada correctamente!');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setCurrentPilot(null);
    setProfileRequired(false);
    setClaimCode('');
    setGeneratedCode('');
    setShowAuthModal(false);
    setActiveTab('ranking');
  };

  const handleChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPilot || !submitChallenge) return;
    setSubmitting(true);

    const { error } = await supabase.from('submissions').upsert(
      {
        pilot_id: currentPilot.id,
        challenge_id: submitChallenge.id,
        temporada: 'Season 1',
        modo: submitChallenge.modo || leagueMode,
        video_entrega: clipUrl,
        notas_piloto: clipNotes || null,
        estado: 'pendiente',
        xp_final: getEffectiveChallengeXp(submitChallenge),
      },
      { onConflict: 'pilot_id,challenge_id' }
    );

    setSubmitting(false);
    if (error) {
      alert('Error al enviar reto: ' + error.message);
    } else {
      setSubmitChallenge(null);
      setClipUrl('');
      setClipNotes('');
      await loadAllData();
      alert('¡Clip enviado a revisión! Aparecerá en el Panel Admin.');
    }
  };

  const handleAdminDecision = async (sub: Submission, decision: 'aprobado' | 'rechazado') => {
    const chObj = challenges.find((c) => c.id === sub.challenge_id);
    const bonus = adminBonus[sub.id] || 0;
    const baseXp = chObj ? getEffectiveChallengeXp(chObj) : sub.xp_final || 0;
    const totalXp = decision === 'aprobado' ? baseXp + bonus : 0;

    const { error } = await supabase
      .from('submissions')
      .update({
        estado: decision,
        bonus_execution: bonus,
        xp_final: totalXp,
        observaciones: adminNotes[sub.id] || sub.observaciones,
      })
      .eq('id', sub.id);

    if (error) {
      alert('Error al calificar: ' + error.message);
    } else {
      await loadAllData();
    }
  };

  const openNewSpotModal = () => {
    setEditingSpotId(null);
    setSpotName('');
    setSpotCountry('México');
    setSpotCity('Estado de México');
    setSpotMunicipio('Ocoyoacac');
    setSpotType('Freestyle / Bando');
    setSpotRisk('Medio');
    setSpotAccess('Libre / Público');
    setSpotRf('Limpia (Baja)');
    setSpotSchedule('Cualquier hora');
    setSpotDesc('');
    setShowSpotModal(true);
  };

  const openEditSpotModal = (spot: SpotItem) => {
    setEditingSpotId(spot.id);
    setSpotName(spot.nombre);
    setSpotCountry(spot.pais || 'México');
    setSpotCity(spot.ciudad || '');
    setSpotMunicipio(spot.municipio || '');
    setSpotType(spot.tipo_vuelo || 'Freestyle / Bando');
    setSpotRisk(spot.nivel_riesgo || 'Medio');
    setSpotAccess(spot.acceso || 'Libre / Público');
    setSpotRf(spot.interferencia_rf || 'Limpia (Baja)');
    setSpotSchedule(spot.mejor_horario || 'Cualquier hora');
    setSpotDesc(spot.descripcion || '');
    if (spot.latitud != null && spot.longitud != null) {
      setSelectedCoords({ lat: Number(spot.latitud), lng: Number(spot.longitud) });
    }
    setShowSpotModal(true);
  };

  const handleSaveSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPilot) return;

    if (editingSpotId) {
      const { error } = await supabase
        .from('spots')
        .update({
          nombre: spotName,
          pais: spotCountry,
          ciudad: spotCity,
          municipio: spotMunicipio,
          tipo_vuelo: spotType,
          nivel_riesgo: spotRisk,
          acceso: spotAccess,
          interferencia_rf: spotRf,
          mejor_horario: spotSchedule,
          descripcion: spotDesc,
          lat: selectedCoords ? selectedCoords.lat : undefined,
          lng: selectedCoords ? selectedCoords.lng : undefined,
          latitud: selectedCoords ? selectedCoords.lat : undefined,
          longitud: selectedCoords ? selectedCoords.lng : undefined,
          updated_by_name: currentPilot.nombre_piloto,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingSpotId);

      if (error) {
        alert('Error al editar spot: ' + error.message);
      } else {
        setShowSpotModal(false);
        setEditingSpotId(null);
        await loadAllData();
      }
    } else {
      if (!selectedCoords) {
        alert('Haz clic en el mapa o usa "Mi Ubicación GPS" para marcar el pin.');
        return;
      }
      const { error } = await supabase.from('spots').insert({
        pilot_id: currentPilot.id,
        nombre: spotName,
        pais: spotCountry,
        ciudad: spotCity,
        municipio: spotMunicipio,
        tipo_vuelo: spotType,
        nivel_riesgo: spotRisk,
        acceso: spotAccess,
        interferencia_rf: spotRf,
        mejor_horario: spotSchedule,
        descripcion: spotDesc,
        lat: selectedCoords.lat,
        lng: selectedCoords.lng,
        latitud: selectedCoords.lat,
        longitud: selectedCoords.lng,
        updated_by_name: currentPilot.nombre_piloto,
      });

      if (error) {
        alert('Error al crear spot: ' + error.message);
      } else {
        setShowSpotModal(false);
        setSelectedCoords(null);
        await loadAllData();
      }
    }
  };

  const handleDeleteSpot = async (spotId: string) => {
    if (!confirm('¿Seguro que quieres borrar este spot del mapa?')) return;
    const { error } = await supabase.from('spots').delete().eq('id', spotId);
    if (error) {
      alert('Error al eliminar spot: ' + error.message);
    } else {
      if (activeSpot?.id === spotId) setActiveSpot(null);
      await loadAllData();
    }
  };

  const handleAddSpotComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPilot || !activeSpot || !newComment.trim()) return;

    const { error } = await supabase.from('spot_comments').insert({
      spot_id: activeSpot.id,
      pilot_id: currentPilot.id,
      comentario: newComment.trim(),
    });

    if (error) {
      alert('Error al comentar: ' + error.message);
    } else {
      setNewComment('');
      await loadAllData();
    }
  };

  const handleCreateVideoPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPilot) return;

    const { error } = await supabase.from('cinematic_posts').insert({
      pilot_id: currentPilot.id,
      titulo: cineTitle,
      video_url: cineUrl,
      categoria: cineCat,
      drone_usado: cineDrone,
      spot_nombre: cineSpot || null,
      tipo_seccion: videoSectionType,
      estado: 'pendiente',
      likes_count: 0,
    });
    if (error) {
      alert('Error al enviar video: ' + error.message);
    } else {
      setShowVideoModal(false);
      setCineTitle('');
      setCineUrl('');
      setCineSpot('');
      await loadAllData();
      alert('¡Video enviado! Aparecerá en la vitrina en cuanto un Admin lo apruebe.');
    }
  };

  // Filtrar catálogo activo por liga ('irl' vs 'sim')
  const modeChallenges = challenges.filter((c) => (c.modo || 'irl') === leagueMode);

  const filteredChallenges =
    tierFilter === 'ALL'
      ? modeChallenges
      : modeChallenges.filter((c) => c.tier_objetivo.toUpperCase() === tierFilter);

  const pendingSubmissions = submissions.filter((s) => s.estado === 'pendiente');
  const pendingVideos = videoPosts.filter((v) => v.estado === 'pendiente');
  const approvedVideos = videoPosts.filter((v) => v.estado === 'aprobado');
  const totalAdminPending = pendingSubmissions.length + pendingVideos.length + regFeedbacks.length;

  // Set real de trucos aprobados del piloto logueado (IRL + SIM)
  const myApprovedSubIds = new Set(
    currentPilot
      ? submissions
          .filter((s) => s.pilot_id === currentPilot.id && s.estado === 'aprobado')
          .map((s) => s.challenge_id)
      : []
  );

  const myCompletedInCurrentMode = modeChallenges.filter((c) => myApprovedSubIds.has(c.id)).length;

  // Rankings ordenados para IRL y para SIM
  const sortedPilotsIrl = [...pilots].sort((a, b) => (b.xp_total || 0) - (a.xp_total || 0));
  const sortedPilotsSim = [...pilots].sort((a, b) => (b.xp_sim || 0) - (a.xp_sim || 0));
  const sortedPilotsByLeague = leagueMode === 'irl' ? sortedPilotsIrl : sortedPilotsSim;

  const leaderPilot = sortedPilotsByLeague[0];
  const leaderXp = leaderPilot
    ? leagueMode === 'irl'
      ? leaderPilot.xp_total
      : leaderPilot.xp_sim || 0
    : 0;

  const filteredPilots = sortedPilotsByLeague
    .map((p, idx) => ({ pilot: p, globalPosition: idx + 1 }))
    .filter(({ pilot }) => {
      const xpVal = leagueMode === 'irl' ? pilot.xp_total : pilot.xp_sim || 0;
      const rankName = getRankInfoFromXp(xpVal).name.toUpperCase();
      const matchesRank = pilotRankFilter === 'ALL' || rankName === pilotRankFilter;
      const q = pilotSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        pilot.nombre_piloto.toLowerCase().includes(q) ||
        (pilot.tag_piloto || '').toLowerCase().includes(q) ||
        (pilot.drone_principal || '').toLowerCase().includes(q);
      return matchesRank && matchesSearch;
    });

  const availableCountries = Array.from(new Set(spots.map((s) => s.pais || 'México')));
  const filteredSpots = spots.filter((s) => {
    const matchesCountry = spotCountryFilter === 'ALL' || (s.pais || 'México') === spotCountryFilter;
    const matchesFav = !onlyFavoriteSpots || favoriteSpotIds.includes(s.id);
    const q = spotSearchFilter.toLowerCase();
    const matchesQuery =
      !q ||
      s.nombre.toLowerCase().includes(q) ||
      (s.ciudad || '').toLowerCase().includes(q) ||
      (s.municipio || '').toLowerCase().includes(q);
    return matchesCountry && matchesFav && matchesQuery;
  });

  const currentSectionVideos = approvedVideos
    .filter((v) =>
      mode === 'cinematic'
        ? v.tipo_seccion === 'cinematic' || !v.tipo_seccion
        : v.tipo_seccion === 'comunidad'
    )
    .sort((a, b) => {
      if (videoSort === 'popular') {
        return (b.likes_count || 0) - (a.likes_count || 0);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const activeRegulation =
    regulations.find((r) => r.country === selectedCountryReg) || regulations[0];

  const fieldTargetPilot = pilots.find((p) => p.id === fieldPilotId) || pilots[0];
  const fieldTargetCompletedSet = new Set(
    fieldTargetPilot
      ? submissions
          .filter((s) => s.pilot_id === fieldTargetPilot.id && s.estado === 'aprobado')
          .map((s) => s.challenge_id)
      : []
  );

  return (
    <div className="min-h-screen bg-[#050914] pb-24 md:pb-16 text-slate-100 selection:bg-[#00FF88] selection:text-[#050914] md:pb-0">
      {/* HEADER COMPACTO */}
      <header className="sticky top-0 z-40 border-b border-sky-400/15 bg-[#050914]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src={NEBULA_LOGO_URL}
              alt="Nebula Fly Logo"
              className="h-9 w-9 rounded-xl border border-[#00FF88]/40 object-cover shadow-[0_0_16px_rgba(0,255,136,0.25)]"
            />
            <h1 className="text-base font-black tracking-wider text-white">
              NEBULA <span className="text-[#00FF88]">FLY</span>
            </h1>
          </div>

          <nav className="order-3 hidden md:flex w-full items-center gap-1 overflow-x-auto rounded-full border border-sky-400/15 bg-[#091124] p-1 lg:order-2 lg:w-auto">
            {[
              { id: 'freestyle', label: 'Freestyle', icon: Flame },
              { id: 'cinematic', label: 'Cinemático', icon: Film },
              { id: 'spots', label: 'Spots', icon: MapPin },
              { id: 'weather', label: 'Clima', icon: CloudSun },
              { id: 'community', label: 'Comunidad', icon: Video },
              { id: 'regulations', label: 'Normatividad', icon: Scale },
              { id: 'workshop', label: 'Taller', icon: Wrench },
              { id: 'simulators', label: 'Simuladores', icon: Gamepad2 },
              { id: 'tools', label: 'Herramientas', icon: Zap },
            ].map((nav) => {
              const IconComp = nav.icon;
              const isActive = mode === nav.id;
              return (
                <button
                  key={nav.id}
                  onClick={() => setMode(nav.id as any)}
                  className={`flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-[#00FF88] text-[#050914] shadow-[0_0_14px_rgba(0,255,136,0.35)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <IconComp className="h-3.5 w-3.5" />
                  {nav.label}
                </button>
              );
            })}
          </nav>

          <div className="order-2 shrink-0 lg:order-3">
            {currentUser && currentPilot ? (
              <div className="flex items-center gap-1 rounded-full border border-[#00FF88]/40 bg-[#091124] p-1 pl-2 shadow-[0_0_15px_rgba(0,255,136,0.12)]">
                <button
                  onClick={() => openPilotDashboard(currentPilot)}
                  title="Abrir mi perfil y estadísticas"
                  className="flex items-center gap-2 text-xs font-bold text-white transition hover:text-[#00FF88]"
                >
                  {currentPilot.foto_url ? (
                    <img
                      src={currentPilot.foto_url}
                      alt={currentPilot.nombre_piloto}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 text-[#00FF88]" />
                  )}
                  <span className="max-w-[110px] truncate">
                    {currentPilot.tag_piloto || currentPilot.nombre_piloto}
                  </span>
                  <span className="hidden rounded-full bg-[#00FF88]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#00FF88] sm:inline">
                    {currentPilot.xp_total.toLocaleString()} XP
                  </span>
                </button>
                <button
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 rounded-full bg-[#00FF88] px-3.5 py-1.5 text-xs font-extrabold text-[#050914] shadow-[0_0_15px_rgba(0,255,136,0.3)] transition hover:bg-[#33ff9f]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Entrar / Vincular
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {loading ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#00FF88] border-t-transparent" />
            <p className="text-sm">Sincronizando telemetría...</p>
          </div>
        ) : mode === 'freestyle' ? (
          <div className="animate-hud-enter">
            {/* HERO STATS */}
            <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:border-sky-400/35">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Users className="h-4 w-4 text-sky-400" />
                  Pilotos Activos
                </div>
                <p className="mt-1 text-2xl font-black text-white">{pilots.length}</p>
              </div>
              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:border-sky-400/35">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Flame className="h-4 w-4 text-[#00FF88]" />
                  Catálogo {leagueMode === 'irl' ? 'Campo (IRL)' : 'Simulador'}
                </div>
                <p className="mt-1 text-2xl font-black text-white">{modeChallenges.length}</p>
              </div>
              <div
                onClick={() => setMode('spots')}
                className="cursor-pointer rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:-translate-y-0.5 hover:border-[#00FF88]/50"
              >
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  Spots en Mapa
                </div>
                <p className="mt-1 text-2xl font-black text-white">{spots.length}</p>
              </div>
              <div
                onClick={() => leaderXp > 0 && leaderPilot && openPilotDashboard(leaderPilot)}
                className="cursor-pointer rounded-2xl border border-[#00FF88]/40 bg-gradient-to-br from-[#00FF88]/15 via-[#091124] to-[#050914] p-4 shadow-[0_0_20px_rgba(0,255,136,0.12)] transition hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#00FF88]">
                  <Crown className="h-4 w-4" />
                  Líder #1 ({leagueMode === 'irl' ? 'IRL' : 'SIM'})
                </div>
                <p className="mt-1 truncate text-xl font-black text-white">
                  {leaderXp > 0
                    ? leaderPilot?.tag_piloto || leaderPilot?.nombre_piloto
                    : 'Sin líder aún'}
                </p>
              </div>
            </section>

            {/* SELECTOR GLOBAL DE LIGA: CAMPO REAL (IRL) VS SIMULADOR FPV */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/20 bg-[#091124] p-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-300">
                <span>Modalidad de Ranking y Catálogo:</span>
              </div>
              <div className="flex flex-1 gap-2 sm:flex-initial">
                <button
                  onClick={() => setLeagueMode('irl')}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition sm:flex-initial ${
                    leagueMode === 'irl'
                      ? 'bg-[#00FF88] text-[#050914] shadow-[0_0_16px_rgba(0,255,136,0.3)]'
                      : 'bg-[#050914] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Flame className="h-4 w-4" />
                  Campo Real (IRL · 60 Retos)
                </button>
                <button
                  onClick={() => setLeagueMode('sim')}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition sm:flex-initial ${
                    leagueMode === 'sim'
                      ? 'bg-cyan-400 text-[#050914] shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                      : 'bg-[#050914] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Gamepad2 className="h-4 w-4" />
                  Simulador FPV (SIM · 60 Retos)
                </button>
              </div>
            </div>

            {/* SUB-PESTAÑAS DE FREESTYLE */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/15 pb-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveTab('ranking')}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                    activeTab === 'ranking'
                      ? 'bg-[#00FF88] text-[#050914] shadow-[0_0_15px_rgba(0,255,136,0.25)]'
                      : 'bg-[#091124] text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Trophy className="h-4 w-4" />
                  Ranking & Pilotos ({pilots.length})
                </button>
                <button
                  onClick={() => setActiveTab('challenges')}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                    activeTab === 'challenges'
                      ? 'bg-[#00FF88] text-[#050914] shadow-[0_0_15px_rgba(0,255,136,0.25)]'
                      : 'bg-[#091124] text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Shield className="h-4 w-4" />
                  Catálogo de Trucos ({modeChallenges.length})
                </button>
                <button
                  onClick={() => setActiveTab('ranks_info')}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                    activeTab === 'ranks_info'
                      ? 'bg-[#00FF88] text-[#050914] shadow-[0_0_15px_rgba(0,255,136,0.25)]'
                      : 'bg-[#091124] text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Award className="h-4 w-4" />
                  Sistema de Rangos
                </button>

                {currentPilot?.role === 'admin' && (
                  <button
                    onClick={() => setActiveTab('admin')}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                      activeTab === 'admin'
                        ? 'bg-amber-400 text-black'
                        : 'border border-amber-400/40 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Panel Admin ({totalAdminPending})
                  </button>
                )}
              </div>
            </div>

            {/* TAB 1: LEADERBOARD CON AURA DINÁMICA POR RANGO */}
            {activeTab === 'ranking' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-3.5">
                  <div className="relative min-w-[220px] flex-1">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar piloto por nombre, @Tag o drone..."
                      value={pilotSearch}
                      onChange={(e) => setPilotSearch(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#050914] py-2 pl-8 pr-3 text-xs text-white focus:border-[#00FF88] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['ALL', 'ONYX', 'DIAMOND', 'PLATINUM', 'GOLD', 'SILVER', 'BRONZE'].map((r) => (
                      <button
                        key={r}
                        onClick={() => setPilotRankFilter(r)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                          pilotRankFilter === r
                            ? 'bg-[#00FF88] text-[#050914]'
                            : 'bg-[#050914] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {r === 'ALL' ? 'Todos' : r}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredPilots.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-xs text-slate-400">
                    No se encontraron pilotos con ese criterio de búsqueda.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredPilots.map(({ pilot, globalPosition }) => {
                      const activeXp = leagueMode === 'irl' ? pilot.xp_total : pilot.xp_sim || 0;
                      const rankInfo = getRankInfoFromXp(activeXp);
                      const progress = Math.min(
                        100,
                        Math.round((activeXp / rankInfo.nextXp) * 100)
                      );
                      const isTopLeader = globalPosition === 1 && activeXp > 0;
                      const realApprovedCount =
                        leagueMode === 'irl'
                          ? pilot.retos_completados
                          : pilot.retos_sim_completados || 0;

                      return (
                        <div
                          key={pilot.id}
                          onClick={() => openPilotDashboard(pilot)}
                          className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-5 transition duration-300 hover:-translate-y-0.5 ${
                            isTopLeader
                              ? 'border-[#00FF88]/75 bg-gradient-to-br from-[#00FF88]/18 via-[#091124] to-[#050914] shadow-[0_0_32px_rgba(0,255,136,0.2)]'
                              : rankInfo.cardAura
                          }`}
                        >
                          {isTopLeader && (
                            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#00FF88] px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#050914]">
                              <Crown className="h-3.5 w-3.5" />
                              #1 Líder {leagueMode === 'irl' ? 'Campo IRL' : 'Simulador'}
                            </div>
                          )}

                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                              <div className="relative">
                                {pilot.foto_url ? (
                                  <img
                                    src={pilot.foto_url}
                                    alt={pilot.nombre_piloto}
                                    style={{ borderColor: rankInfo.hex }}
                                    className="h-12 w-12 shrink-0 rounded-full border-2 object-cover"
                                  />
                                ) : (
                                  <div
                                    style={{ borderColor: rankInfo.hex, color: rankInfo.hex }}
                                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-[#050914] text-sm font-black"
                                  >
                                    #{globalPosition}
                                  </div>
                                )}
                                <span className="absolute -bottom-1 -right-1 rounded-full border border-[#00FF88]/40 bg-[#050914] px-1.5 py-0.2 text-[10px] font-black text-[#00FF88]">
                                  #{globalPosition}
                                </span>
                              </div>

                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-extrabold text-white group-hover:text-[#00FF88]">
                                    {pilot.nombre_piloto}
                                  </h3>
                                  {pilot.tag_piloto && (
                                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#00FF88]">
                                      @{pilot.tag_piloto}
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                                      TIER_STYLES[rankInfo.name] || TIER_STYLES.Bronze
                                    }`}
                                  >
                                    {rankInfo.name}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400">
                                  {pilot.estilos_vuelo || pilot.especialidad} ·{' '}
                                  <span className="text-slate-200">{pilot.drone_principal}</span>
                                </p>
                              </div>
                            </div>

                            <div className="text-right">
                              <p className="text-lg font-black text-white">
                                {activeXp.toLocaleString()}{' '}
                                <span className="text-xs text-[#00FF88]">XP</span>
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {realApprovedCount} / 60 retos
                              </p>
                            </div>
                          </div>

                          <div className="mt-4">
                            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                              <span>Ver perfil completo (IRL + SIM)</span>
                              <span>
                                {activeXp.toLocaleString()} / {rankInfo.nextXp.toLocaleString()} XP
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#00FF88] to-sky-400 transition-all duration-700"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CATÁLOGO DE TRUCOS CON INDICADOR DE COMPLETADOS EN IRL Y SIM */}
            {activeTab === 'challenges' && (
              <div>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {['ALL', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'ONYX'].map(
                      (tier) => (
                        <button
                          key={tier}
                          onClick={() => {
                            setTierFilter(tier);
                            setHighlightedChallengeId(null);
                          }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                            tierFilter === tier
                              ? 'bg-[#00FF88] text-[#050914]'
                              : 'border border-sky-400/15 bg-[#091124] text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {tier === 'ALL' ? `Todos (${modeChallenges.length})` : tier}
                        </button>
                      )
                    )}
                  </div>

                  {currentPilot && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#00FF88]/40 bg-[#00FF88]/10 px-3.5 py-1.5 text-xs font-extrabold text-[#00FF88]">
                      <CheckCircle2 className="h-4 w-4" />
                      Tu progreso {leagueMode.toUpperCase()}: {myCompletedInCurrentMode} /{' '}
                      {modeChallenges.length} dominados
                    </div>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredChallenges.map((ch) => {
                    const userSub = currentPilot
                      ? submissions.find(
                          (s) => s.pilot_id === currentPilot.id && s.challenge_id === ch.id
                        )
                      : null;
                    const isCompleted = myApprovedSubIds.has(ch.id);
                    const isHighlighted = highlightedChallengeId === ch.id;
                    const ytThumb = getYoutubeThumbnail(ch.video_referencia);
                    const effectiveXp = getEffectiveChallengeXp(ch);

                    return (
                      <div
                        id={`challenge-${ch.id}`}
                        key={ch.id}
                        className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition duration-300 ${
                          isHighlighted
                            ? 'ring-2 ring-[#00FF88] border-[#00FF88] bg-[#091124]'
                            : isCompleted
                            ? 'border-[#00FF88]/80 bg-gradient-to-b from-[#00FF88]/20 via-[#091124] to-[#050914] shadow-[0_0_26px_rgba(0,255,136,0.2)]'
                            : ch.featured
                            ? 'border-amber-400/60 bg-gradient-to-b from-amber-950/30 via-[#091124] to-[#050914]'
                            : 'border-sky-400/15 bg-[#091124]/85 opacity-95 hover:border-sky-400/40 hover:opacity-100'
                        }`}
                      >
                        <div>
                          {ytThumb && (
                            <a
                              href={ch.video_referencia || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="group relative block aspect-video w-full overflow-hidden bg-[#050914]"
                            >
                              <img
                                src={ytThumb}
                                alt={ch.truco}
                                className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                                  isCompleted ? 'opacity-95' : 'opacity-70 group-hover:opacity-95'
                                }`}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#091124] via-black/15 to-transparent" />

                              {isCompleted ? (
                                <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#00FF88] px-2 py-0.5 text-[10px] font-black uppercase text-[#050914] shadow-md">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Dominado · {ch.id}
                                </span>
                              ) : (
                                <span className="absolute left-2.5 top-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-300 backdrop-blur-sm">
                                  {ch.id}
                                </span>
                              )}

                              {ch.featured && (
                                <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-black shadow-md">
                                  <Star className="h-3 w-3 fill-current" /> Reto Semanal +25% XP
                                </span>
                              )}

                              <span
                                className={`absolute right-2.5 top-2.5 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm ${
                                  TIER_STYLES[ch.tier_objetivo] || TIER_STYLES.Bronze
                                }`}
                              >
                                {ch.tier_objetivo} · +{effectiveXp} XP
                              </span>
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00FF88] text-[#050914] shadow-lg">
                                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                                </div>
                              </div>
                            </a>
                          )}

                          <div className="p-5">
                            {!ytThumb && (
                              <div className="mb-3 flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-bold text-[#00FF88]">
                                  {isCompleted ? `✓ ${ch.id}` : ch.id}
                                </span>
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    TIER_STYLES[ch.tier_objetivo] || TIER_STYLES.Bronze
                                  }`}
                                >
                                  {ch.tier_objetivo} · +{effectiveXp} XP
                                </span>
                              </div>
                            )}
                            <h3 className="text-base font-extrabold text-white">{ch.truco}</h3>
                            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
                              {ch.descripcion}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 border-t border-white/10 px-5 py-3">
                          {ch.video_referencia && (
                            <a
                              href={ch.video_referencia}
                              target="_blank"
                              rel="noreferrer"
                              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/15 hover:text-white"
                            >
                              <Play className="h-3.5 w-3.5 text-sky-400" />
                              Tutorial
                            </a>
                          )}

                          {isCompleted ? (
                            <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#00FF88] px-3 py-2 text-xs font-black text-[#050914] shadow-[0_0_15px_rgba(0,255,136,0.25)]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Completado
                            </span>
                          ) : userSub?.estado === 'pendiente' ? (
                            <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-bold text-amber-300">
                              <Clock className="h-3.5 w-3.5" />
                              En Revisión
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                if (!currentPilot) {
                                  setShowAuthModal(true);
                                } else {
                                  setSubmitChallenge(ch);
                                }
                              }}
                              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:border-[#00FF88] hover:bg-[#00FF88]/20 hover:text-[#00FF88]"
                            >
                              <FolderUp className="h-3.5 w-3.5" />
                              Subir Clip
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: SISTEMA DE RANGOS (MARCA IRL Y SIM SIMULTÁNEAMENTE) */}
            {activeTab === 'ranks_info' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                    <Award className="h-4 w-4" />
                    Progresión Competitiva Nebula Fly
                  </div>
                  <h2 className="mt-1 text-2xl font-black text-white">Sistema de Rangos</h2>
                  <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                    Visualiza tu rango actual tanto en Campo Real (IRL) como en Simulador FPV (SIM) escalando desde Bronze hasta Onyx.
                  </p>
                </div>

                <div className="space-y-3">
                  {RANK_SYSTEM_TIERS.map((rank, idx) => {
                    const irlXp = currentPilot ? currentPilot.xp_total || 0 : -1;
                    const simXp = currentPilot ? currentPilot.xp_sim || 0 : -1;
                    const isMyIrlRank =
                      currentPilot && irlXp >= rank.minXp && irlXp <= rank.maxXp;
                    const isMySimRank =
                      currentPilot && simXp >= rank.minXp && simXp <= rank.maxXp;

                    return (
                      <div
                        key={rank.name}
                        className={`flex flex-col justify-between gap-4 rounded-2xl border bg-gradient-to-r p-5 transition hover:-translate-y-0.5 sm:flex-row sm:items-center ${rank.border} ${rank.bg}`}
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`flex h-11 w-11 shrink-0 rotate-45 items-center justify-center rounded-xl border-2 bg-[#050914] ${rank.border}`}
                          >
                            <span className={`-rotate-45 text-xs font-black ${rank.color}`}>
                              #{6 - idx}
                            </span>
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className={`text-xl font-black tracking-wide ${rank.color}`}>
                                {rank.name}
                              </h3>
                              {isMyIrlRank && (
                                <span className="rounded-full bg-[#00FF88] px-2.5 py-0.5 text-[10px] font-black text-[#050914]">
                                  🔥 TU RANGO IRL
                                </span>
                              )}
                              {isMySimRank && (
                                <span className="rounded-full bg-cyan-400 px-2.5 py-0.5 text-[10px] font-black text-[#050914]">
                                  🎮 TU RANGO SIM
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="font-mono text-sm font-black text-white sm:w-48">
                          {rank.rangeText}
                        </div>

                        <p className="text-xs leading-relaxed text-slate-300 sm:max-w-md">
                          {rank.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: PANEL ADMIN */}
            {activeTab === 'admin' && currentPilot?.role === 'admin' && (
              <div className="space-y-8">
                <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5">
                  <h2 className="text-lg font-extrabold text-amber-300">
                    Panel de Control · Admin Nebula Fly
                  </h2>
                  <p className="text-xs text-slate-300">
                    Valida o ajusta trucos en campo/simulador en tiempo real, edita o crea ejercicios con link de YouTube y destaca el Reto Semanal (+25%).
                  </p>
                </div>

                {/* 0. VALIDADOR RÁPIDO EN CAMPO / SIMULADOR */}
                <div className="space-y-4 rounded-2xl border border-[#00FF88]/35 bg-[#091124] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FF88]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF88]">
                        <CheckCircle2 className="h-4 w-4" />
                        Validación Rápida ({leagueMode === 'irl' ? 'Campo IRL' : 'Simulador SIM'})
                      </span>
                      <p className="mt-1 text-xs text-slate-400">
                        Toca un reto para aprobarlo o quitarlo. El trigger de Supabase sincroniza XP, contador y rango al instante.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={fieldTargetPilot?.id || ''}
                        onChange={(e) => setFieldPilotId(e.target.value)}
                        className="rounded-xl border border-[#00FF88]/40 bg-[#050914] px-3 py-2 text-xs font-extrabold text-white"
                      >
                        {pilots.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre_piloto} (
                            {(leagueMode === 'irl' ? p.xp_total : p.xp_sim || 0).toLocaleString()}{' '}
                            XP)
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        placeholder="Filtrar truco (ej. Powerloop)..."
                        value={fieldSearch}
                        onChange={(e) => setFieldSearch(e.target.value)}
                        className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  {fieldTargetPilot && (
                    <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                      {modeChallenges
                        .filter(
                          (c) =>
                            !fieldSearch.trim() ||
                            c.truco.toLowerCase().includes(fieldSearch.toLowerCase()) ||
                            c.id.toLowerCase().includes(fieldSearch.toLowerCase())
                        )
                        .map((ch) => {
                          const done = fieldTargetCompletedSet.has(ch.id);
                          const busy = togglingFieldTrick === ch.id;
                          const effXp = getEffectiveChallengeXp(ch);
                          return (
                            <button
                              key={ch.id}
                              disabled={busy}
                              onClick={() => handleToggleFieldValidation(fieldTargetPilot, ch)}
                              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                                done
                                  ? 'border-[#00FF88]/50 bg-[#00FF88]/15 text-[#00FF88]'
                                  : 'border-white/10 bg-[#050914] text-slate-300 hover:border-white/25'
                              }`}
                            >
                              <span className="truncate pr-2">
                                <strong>{ch.id}</strong> · {ch.truco}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] font-bold">
                                {busy ? '...' : done ? '✓ Aprobado' : `+${effXp} XP`}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>

                {/* 0.5 EDITOR / CREADOR DE CATÁLOGO DE TRUCOS (CON LINK DE YOUTUBE Y RETO SEMANAL) */}
                <div className="space-y-4 rounded-2xl border border-sky-400/25 bg-[#091124] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-extrabold text-sky-300">
                        <Edit3 className="h-4 w-4" />
                        Editor & Creador de Catálogo (
                        {leagueMode === 'irl' ? 'Campo IRL' : 'Simulador SIM'})
                      </span>
                      <p className="mt-1 text-xs text-slate-400">
                        Toca cualquier truco para editar su nombre, XP, link de tutorial en YouTube o activarlo como Reto Semanal (+25% XP).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreateNewChallenge}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00FF88] px-3.5 py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                    >
                      <Plus className="h-4 w-4" /> Nuevo Truco ({leagueMode.toUpperCase()})
                    </button>
                  </div>

                  {editingChallenge && (
                    <form
                      onSubmit={handleSaveChallengeEdit}
                      className="space-y-3 rounded-xl border border-[#00FF88]/40 bg-[#050914] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase text-[#00FF88]">
                          {isCreatingChallenge
                            ? `Creando Nuevo Truco (${leagueMode.toUpperCase()})`
                            : `Editando ${editingChallenge.id}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingChallenge(null);
                            setIsCreatingChallenge(false);
                          }}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-4">
                        <input
                          type="text"
                          required
                          disabled={!isCreatingChallenge}
                          value={editingChallenge.id}
                          onChange={(e) =>
                            setEditingChallenge({ ...editingChallenge, id: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 font-mono text-xs text-white disabled:opacity-60"
                          placeholder="ID (ej. R061)"
                        />
                        <input
                          type="text"
                          required
                          value={editingChallenge.truco}
                          onChange={(e) =>
                            setEditingChallenge({ ...editingChallenge, truco: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white sm:col-span-2"
                          placeholder="Nombre del truco"
                        />
                        <select
                          value={editingChallenge.tier_objetivo}
                          onChange={(e) =>
                            setEditingChallenge({
                              ...editingChallenge,
                              tier_objetivo: e.target.value,
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                        >
                          {['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Onyx'].map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="text-[10px] text-slate-400">XP Base</label>
                          <input
                            type="number"
                            required
                            value={editingChallenge.xp_base}
                            onChange={(e) =>
                              setEditingChallenge({
                                ...editingChallenge,
                                xp_base: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                            placeholder="XP Base"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[10px] text-slate-400">
                            Link de YouTube Tutorial / Ejemplo (se genera portada automática)
                          </label>
                          <input
                            type="url"
                            value={editingChallenge.video_referencia || ''}
                            onChange={(e) =>
                              setEditingChallenge({
                                ...editingChallenge,
                                video_referencia: e.target.value,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                            placeholder="https://www.youtube.com/watch?v=..."
                          />
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        required
                        value={editingChallenge.descripcion}
                        onChange={(e) =>
                          setEditingChallenge({
                            ...editingChallenge,
                            descripcion: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                        placeholder="Descripción técnica de cómo ejecutar la maniobra..."
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-300">
                          <input
                            type="checkbox"
                            checked={Boolean(editingChallenge.featured)}
                            onChange={(e) =>
                              setEditingChallenge({
                                ...editingChallenge,
                                featured: e.target.checked,
                              })
                            }
                          />
                          ⭐ Activar como Reto Semanal Destacado (+25% XP automático)
                        </label>
                        <button
                          type="submit"
                          disabled={savingChallenge}
                          className="rounded-lg bg-[#00FF88] px-4 py-1.5 text-xs font-extrabold text-[#050914]"
                        >
                          {savingChallenge
                            ? 'Guardando...'
                            : isCreatingChallenge
                            ? 'Crear Truco en Catálogo'
                            : 'Guardar Cambios'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {modeChallenges.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setIsCreatingChallenge(false);
                          setEditingChallenge(c);
                        }}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#050914] px-3 py-2 text-left text-xs hover:border-sky-400/50"
                      >
                        <span className="truncate pr-2 text-white">
                          <strong>{c.id}</strong> · {c.truco}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] font-bold text-[#00FF88]">
                          {getEffectiveChallengeXp(c)} XP {c.featured ? '⭐' : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1. RETOS PENDIENTES */}
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Retos Ranked Pendientes ({pendingSubmissions.length})
                  </h3>
                  {pendingSubmissions.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#091124] p-6 text-center text-xs text-slate-400">
                      No hay retos pendientes por revisar.
                    </div>
                  ) : (
                    pendingSubmissions.map((sub) => {
                      const subPilot = pilots.find((p) => p.id === sub.pilot_id);
                      const subCh = challenges.find((c) => c.id === sub.challenge_id);
                      return (
                        <div
                          key={sub.id}
                          className="rounded-2xl border border-white/10 bg-[#091124] p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <span className="rounded bg-[#00FF88]/20 px-2 py-0.5 text-xs font-bold text-[#00FF88]">
                                {sub.challenge_id} · {subCh?.truco}
                              </span>
                              <h3 className="mt-2 text-base font-bold text-white">
                                Piloto: {subPilot?.nombre_piloto} (XP: +
                                {subCh ? getEffectiveChallengeXp(subCh) : sub.xp_final})
                              </h3>
                              {(sub.notas_piloto || sub.observaciones) && (
                                <p className="mt-1 text-xs text-slate-400">
                                  Nota: &ldquo;{sub.notas_piloto || sub.observaciones}&rdquo;
                                </p>
                              )}
                            </div>

                            {sub.video_entrega && (
                              <div className="w-full sm:w-64">
                                <CleanVideoCardPreview
                                  url={sub.video_entrega}
                                  title={subCh?.truco || sub.challenge_id}
                                  compact
                                />
                              </div>
                            )}
                          </div>

                          <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
                            <input
                              type="number"
                              placeholder="Bonus XP (ej. 200)"
                              value={adminBonus[sub.id] || ''}
                              onChange={(e) =>
                                setAdminBonus({ ...adminBonus, [sub.id]: Number(e.target.value) })
                              }
                              className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              placeholder="Feedback del Admin"
                              value={adminNotes[sub.id] || ''}
                              onChange={(e) =>
                                setAdminNotes({ ...adminNotes, [sub.id]: e.target.value })
                              }
                              className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleAdminDecision(sub, 'aprobado')}
                                className="flex-1 rounded-lg bg-[#00FF88] py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                              >
                                Aprobar (+XP)
                              </button>
                              <button
                                onClick={() => handleAdminDecision(sub, 'rechazado')}
                                className="rounded-lg bg-red-600/80 px-3 py-2 text-xs font-bold text-white hover:bg-red-600"
                              >
                                Rechazar
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* 2. VIDEOS POR APROBAR */}
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Videos por Aprobar · Cinemático & Comunidad ({pendingVideos.length})
                  </h3>
                  {pendingVideos.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#091124] p-6 text-center text-xs text-slate-400">
                      No hay videos pendientes de moderación.
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {pendingVideos.map((vid) => (
                        <div
                          key={vid.id}
                          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#091124] p-4"
                        >
                          <div>
                            <CleanVideoCardPreview url={vid.video_url} title={vid.titulo} compact />
                            <div className="mt-3">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  vid.tipo_seccion === 'comunidad'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-cyan-500/20 text-cyan-300'
                                }`}
                              >
                                {vid.tipo_seccion === 'comunidad' ? 'Comunidad' : 'Cinemático'} ·{' '}
                                {vid.categoria}
                              </span>
                              <h4 className="mt-1 text-sm font-bold text-white">{vid.titulo}</h4>
                              <p className="text-xs text-slate-400">
                                Por {vid.pilots?.nombre_piloto} · {vid.drone_usado}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex gap-2 border-t border-white/10 pt-3">
                            <button
                              onClick={() => handleModerateVideo(vid.id, 'aprobado')}
                              className="flex-1 rounded-lg bg-[#00FF88] py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                            >
                              Aprobar y Publicar
                            </button>
                            <button
                              onClick={() => handleModerateVideo(vid.id, 'eliminar')}
                              className="rounded-lg bg-red-600/80 px-3 py-2 text-xs font-bold text-white hover:bg-red-600"
                            >
                              Descartar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. AUDITORÍA DE PILOTOS & GESTIÓN DE ADMINS */}
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Auditoría de Pilotos & Equipo Admin ({pilots.length})
                  </h3>
                  <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#091124]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-white/[0.03] text-slate-400">
                          <th className="px-4 py-3">ID / Piloto</th>
                          <th className="px-3 py-3">Cuenta</th>
                          <th className="px-3 py-3">IRL XP</th>
                          <th className="px-3 py-3">SIM XP</th>
                          <th className="px-3 py-3">Spots</th>
                          <th className="px-3 py-3">Videos</th>
                          <th className="px-4 py-3 text-right">Rol Admin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {pilots.map((p) => {
                          const isAdmin = p.role === 'admin';
                          const isOwner = p.legacy_id === 'P001';
                          const pilotSpotsCount = spots.filter((sp) => sp.pilot_id === p.id).length;
                          const pilotVidsCount = videoPosts.filter((v) => v.pilot_id === p.id).length;
                          const rInfo = getRankInfoFromXp(p.xp_total);

                          return (
                            <tr key={p.id} className="hover:bg-white/[0.02]">
                              <td className="px-4 py-3">
                                <button
                                  onClick={() => openPilotDashboard(p)}
                                  className="font-bold text-white hover:text-[#00FF88]"
                                >
                                  {p.legacy_id} · {p.nombre_piloto}
                                </button>
                              </td>
                              <td className="px-3 py-3">
                                {p.auth_user_id ? (
                                  <span className="rounded bg-[#00FF88]/20 px-2 py-0.5 text-[10px] font-bold text-[#00FF88]">
                                    Vinculada
                                  </span>
                                ) : (
                                  <span className="rounded bg-slate-700/50 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                                    Sin vincular
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3 font-bold text-slate-200">
                                {p.xp_total.toLocaleString()} XP ({rInfo.name} ·{' '}
                                {p.retos_completados}/60)
                              </td>
                              <td className="px-3 py-3 font-bold text-cyan-300">
                                {(p.xp_sim || 0).toLocaleString()} XP (
                                {p.retos_sim_completados || 0}/60)
                              </td>
                              <td className="px-3 py-3 font-bold text-cyan-400">{pilotSpotsCount}</td>
                              <td className="px-3 py-3 font-bold text-violet-400">{pilotVidsCount}</td>
                              <td className="px-4 py-3 text-right">
                                {!p.auth_user_id && p.role === 'pilot' && (
                                  <button disabled={generatingCode} onClick={() => handleGenerateClaimCode(p)} className="mr-2 rounded-lg bg-emerald-900/50 px-2 py-1 text-xs text-emerald-300">{authText.generate}</button>
                                )}
                                {isOwner ? (
                                  <span className="text-[11px] font-bold text-amber-400">
                                    Admin Principal
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleToggleAdminRole(p)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                      isAdmin
                                        ? 'bg-red-950/70 text-red-300 hover:bg-red-900/70'
                                        : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                                    }`}
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    {isAdmin ? 'Quitar Admin' : 'Hacer Admin'}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. EDITAR NORMATIVIDAD + SUGERENCIAS RECIBIDAS */}
                <div className="space-y-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Editar Normatividad por País & Reportes de Pilotos ({regFeedbacks.length})
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {regulations.map((reg) => (
                      <button
                        key={reg.id}
                        onClick={() => setEditingReg(reg)}
                        className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-[#00FF88]"
                      >
                        <img
                          src={`https://flagcdn.com/w40/${reg.country_code.toLowerCase()}.png`}
                          alt={reg.country}
                          className="h-4 w-6 rounded-xs object-cover"
                        />
                        Editar {reg.country}
                      </button>
                    ))}
                  </div>

                  {editingReg && (
                    <form
                      onSubmit={handleSaveRegulation}
                      className="space-y-3 rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-extrabold uppercase text-[#00FF88]">
                          Editando Normatividad · {editingReg.country}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingReg(null)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={editingReg.authority}
                        onChange={(e) => setEditingReg({ ...editingReg, authority: e.target.value })}
                        className="w-full rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                        placeholder="Autoridad y Norma"
                      />
                      <textarea
                        rows={2}
                        value={editingReg.summary}
                        onChange={(e) => setEditingReg({ ...editingReg, summary: e.target.value })}
                        className="w-full rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                        placeholder="Resumen de reglas"
                      />
                      <input
                        type="text"
                        value={editingReg.tips}
                        onChange={(e) => setEditingReg({ ...editingReg, tips: e.target.value })}
                        className="w-full rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                        placeholder="Recomendación práctica"
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="url"
                          value={editingReg.rules_url}
                          onChange={(e) =>
                            setEditingReg({ ...editingReg, rules_url: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                          placeholder="URL Reglamento Oficial"
                        />
                        <input
                          type="url"
                          value={editingReg.map_url}
                          onChange={(e) => setEditingReg({ ...editingReg, map_url: e.target.value })}
                          className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                          placeholder="URL Mapa Zonas Restringidas"
                        />
                      </div>
                      <button
                        type="submit"
                        className="rounded-lg bg-[#00FF88] px-4 py-2 text-xs font-extrabold text-[#050914]"
                      >
                        Guardar Cambios de Normatividad
                      </button>
                    </form>
                  )}

                  {regFeedbacks.length > 0 && (
                    <div className="space-y-2">
                      {regFeedbacks.map((fb) => (
                        <div
                          key={fb.id}
                          className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#091124] p-3.5"
                        >
                          <div>
                            <span className="rounded bg-[#00FF88]/20 px-2 py-0.5 text-[10px] font-bold text-[#00FF88]">
                              {fb.pais} · {fb.pilots?.nombre_piloto || 'Piloto'}
                            </span>
                            <p className="mt-1 text-xs text-slate-200">{fb.mensaje}</p>
                          </div>
                          <button
                            onClick={() => handleDeleteRegFeedback(fb.id)}
                            className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/20"
                          >
                            Marcar Revisado
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : mode === 'spots' ? (
          /* MÓDULO MAPA DE SPOTS */
          <div className="animate-hud-enter space-y-6">
            <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-white">Mapa Táctico de Spots FPV</h2>
                  <p className="text-xs text-slate-400">
                    Capas Callejero, Topográfico e Híbrido, perfil topográfico punto por punto, información de acceso/RF y navegación directa.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleLocateUser}
                    className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/40 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-900/50"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Mi Ubicación GPS
                  </button>
                  <button
                    onClick={() => {
                      if (!currentPilot) {
                        setShowAuthModal(true);
                      } else if (!selectedCoords) {
                        alert(
                          'Primero haz clic en el mapa con la herramienta "Marcar Spot" (o presiona Mi Ubicación GPS) para colocar el pin.'
                        );
                      } else {
                        openNewSpotModal();
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-[#00FF88] px-4 py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                  >
                    <Plus className="h-4 w-4" />
                    {selectedCoords ? 'Registrar Spot en este Pin' : 'Agregar Spot'}
                  </button>
                </div>
              </div>

              {selectedCoords && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00FF88]/40 bg-[#00FF88]/10 px-4 py-2.5 text-xs text-emerald-100">
                  <span>
                    📍 Pin marcado en: <strong>{selectedCoords.lat}, {selectedCoords.lng}</strong>
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setWeatherTargetCoords(selectedCoords);
                        setWeatherTargetLabel(`Pin (${selectedCoords.lat}, ${selectedCoords.lng})`);
                        setMode('weather');
                      }}
                      className="rounded-lg bg-amber-400 px-3 py-1 font-bold text-black hover:bg-amber-300"
                    >
                      ☀️ Ver Clima aquí
                    </button>
                    <button
                      onClick={() => {
                        if (!currentPilot) setShowAuthModal(true);
                        else openNewSpotModal();
                      }}
                      className="rounded-lg bg-[#00FF88] px-3 py-1 font-extrabold text-[#050914]"
                    >
                      Completar datos del Spot →
                    </button>
                  </div>
                </div>
              )}

              <SpotMap
                spots={filteredSpots}
                selectedCoords={selectedCoords}
                onSelectCoords={(lat, lng) => setSelectedCoords({ lat, lng })}
                onSelectSpot={(spot) => setActiveSpot(spot)}
                center={mapCenter}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <Globe className="h-4 w-4 text-[#00FF88]" />
                Filtrar Spots:
              </div>
              <select
                value={spotCountryFilter}
                onChange={(e) => setSpotCountryFilter(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#050914] px-3 py-1.5 text-xs text-white"
              >
                <option value="ALL">Todos los países ({spots.length})</option>
                {availableCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="relative min-w-[200px] flex-1">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, estado o municipio..."
                  value={spotSearchFilter}
                  onChange={(e) => setSpotSearchFilter(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#050914] py-1.5 pl-8 pr-3 text-xs text-white"
                />
              </div>
              {currentPilot && (
                <button
                  onClick={() => setOnlyFavoriteSpots(!onlyFavoriteSpots)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    onlyFavoriteSpots
                      ? 'bg-[#00FF88] text-[#050914]'
                      : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Mis Favoritos ({favoriteSpotIds.length})
                </button>
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-400">
                  Spots Encontrados ({filteredSpots.length})
                </h3>
                {filteredSpots.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                    No hay spots con ese filtro todavía. Haz clic en el mapa para registrar uno.
                  </div>
                ) : (
                  filteredSpots.map((spot) => {
                    const isFav = favoriteSpotIds.includes(spot.id);
                    return (
                      <div
                        key={spot.id}
                        onClick={() => {
                          setActiveSpot(spot);
                          if (spot.latitud != null && spot.longitud != null) {
                            setMapCenter([Number(spot.latitud), Number(spot.longitud)]);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-4 transition ${
                          activeSpot?.id === spot.id
                            ? 'border-[#00FF88] bg-[#00FF88]/10'
                            : 'border-sky-400/15 bg-[#091124]/90 hover:border-sky-400/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-white">{spot.nombre}</h4>
                            <p className="mt-0.5 text-xs text-[#00FF88]">
                              {spot.pais || 'México'} · {spot.ciudad}
                              {spot.municipio ? ` · ${spot.municipio}` : ''} · {spot.tipo_vuelo}
                            </p>
                          </div>
                          <div
                            className="flex flex-wrap items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {spot.latitud != null && spot.longitud != null && (
                              <>
                                <button
                                  onClick={() => {
                                    setWeatherTargetCoords({
                                      lat: Number(spot.latitud),
                                      lng: Number(spot.longitud),
                                    });
                                    setWeatherTargetLabel(spot.nombre);
                                    setMode('weather');
                                  }}
                                  className="rounded-lg bg-amber-400/20 px-2 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-400/30"
                                >
                                  ☀️ Clima
                                </button>
                                <a
                                  href={`https://www.google.com/maps/dir/?api=1&destination=${spot.latitud},${spot.longitud}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#00FF88]/20 px-2 py-1 text-[11px] font-bold text-[#00FF88] hover:bg-[#00FF88]/30"
                                >
                                  <Navigation className="h-3 w-3" /> Google Maps
                                </a>
                              </>
                            )}
                            <button
                              onClick={() => handleToggleFavoriteSpot(spot.id)}
                              className={`rounded-lg p-1.5 transition ${
                                isFav
                                  ? 'bg-[#00FF88]/20 text-[#00FF88]'
                                  : 'bg-white/5 text-slate-400 hover:text-white'
                              }`}
                            >
                              {isFav ? (
                                <BookmarkCheck className="h-4 w-4" />
                              ) : (
                                <Bookmark className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                          <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">
                            🚪 Acceso: <strong>{spot.acceso || 'Libre / Público'}</strong>
                          </span>
                          <span className="rounded bg-white/5 px-2 py-0.5 text-cyan-300">
                            📡 RF: <strong>{spot.interferencia_rf || 'Limpia (Baja)'}</strong>
                          </span>
                          <span className="rounded bg-white/5 px-2 py-0.5 text-emerald-300">
                            🕒 Horario: <strong>{spot.mejor_horario || 'Cualquier hora'}</strong>
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-300">{spot.descripcion}</p>

                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                          <span>
                            Riesgo: <strong className="text-amber-300">{spot.nivel_riesgo}</strong> ·{' '}
                            {spot.updated_by_name
                              ? `Editado por ${spot.updated_by_name}`
                              : 'Spot verificado'}
                          </span>
                          {currentPilot && (
                            <div
                              className="flex items-center gap-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => openEditSpotModal(spot)}
                                className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-slate-200 hover:bg-white/20"
                              >
                                <Edit3 className="h-3 w-3" /> Editar
                              </button>
                              <button
                                onClick={() => handleDeleteSpot(spot.id)}
                                className="inline-flex items-center gap-1 rounded bg-red-950/60 px-2 py-1 text-red-300 hover:bg-red-900/60"
                              >
                                <Trash2 className="h-3 w-3" /> Borrar
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-5">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <MessageSquare className="h-4 w-4 text-[#00FF88]" />
                  <h3 className="text-sm font-extrabold text-white">
                    {activeSpot
                      ? `Comentarios · ${activeSpot.nombre}`
                      : 'Selecciona un spot para comentar'}
                  </h3>
                </div>

                {activeSpot ? (
                  <div className="mt-4 space-y-4">
                    <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                      {spotComments.filter((c) => c.spot_id === activeSpot.id).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          Nadie ha comentado este spot aún. Comparte tips de frecuencia VTX, acceso o seguridad.
                        </p>
                      ) : (
                        spotComments
                          .filter((c) => c.spot_id === activeSpot.id)
                          .map((c) => (
                            <div key={c.id} className="rounded-xl bg-[#050914] p-3">
                              <p className="text-xs font-bold text-[#00FF88]">
                                {c.pilots?.nombre_piloto || 'Piloto'}
                              </p>
                              <p className="mt-1 text-xs text-slate-200">{c.comentario}</p>
                            </div>
                          ))
                      )}
                    </div>

                    <form onSubmit={handleAddSpotComment} className="flex gap-2">
                      <input
                        type="text"
                        placeholder={
                          currentPilot
                            ? 'Escribe un consejo o reporte del spot...'
                            : 'Inicia sesión para comentar'
                        }
                        disabled={!currentPilot}
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        className="flex-1 rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={!currentPilot}
                        className="rounded-xl bg-[#00FF88] px-3.5 py-2 text-[#050914] hover:bg-[#33ff9f] disabled:opacity-40"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <p className="mt-6 text-center text-xs text-slate-400">
                    Haz clic en un dron del mapa o en una tarjeta de spot para ver sus reportes y dejar comentarios.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : mode === 'weather' ? (
          <WeatherPreFlight
            spots={spots}
            initialCoords={weatherTargetCoords}
            initialLabel={weatherTargetLabel}
          />
        ) : mode === 'tools' ? (
          <div className="animate-hud-enter">
            <FieldTools
             pilots={pilots}
              currentPilotId={currentPilot?.id ?? null}
              currentPilotName={
                currentPilot
                  ? currentPilot.tag_piloto
                    ? `${currentPilot.nombre_piloto} (@${currentPilot.tag_piloto})`
                    : currentPilot.nombre_piloto
                  : 'Yo (Piloto)'
              }
            />
          </div>
        ) : mode === 'simulators' ? (
          /* SIMULADORES FPV CON FALLBACK INFALIBLE DE PORTADAS + PREVIEW VIDEO */
          <section className="animate-hud-enter space-y-6">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                <Gamepad2 className="h-4 w-4" />
                Entrenamiento Virtual & Memoria Muscular
              </div>
              <h2 className="mt-2 text-2xl font-black text-white">
                Simuladores FPV Recomendados
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
  Plataformas recomendadas para entrenar memoria muscular, rates y control en PC/Mac antes de volar en campo.
</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SIMULATORS_LIST.map((sim) => {
                return (
                  <div
                    key={sim.name}
                    className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#091124] transition duration-300 hover:-translate-y-1 hover:shadow-xl ${sim.accent}`}
                  >
                    <div>
                      <div className="relative h-40 w-full overflow-hidden bg-[#050914]">
                        <SimulatorCoverImage covers={sim.covers} name={sim.name} />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091124] via-transparent to-black/30" />
                        <span className="absolute left-2.5 top-2.5 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                          {sim.platform}
                        </span>
                      </div>

                      <div className="p-4">
                        <h3 className="text-base font-black text-white">{sim.name}</h3>
                        <p className="mt-0.5 text-[11px] font-bold opacity-90">{sim.focus}</p>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{sim.desc}</p>
                      </div>
                    </div>

                    <a
                      href={sim.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block border-t border-white/10 px-4 py-3 text-xs font-extrabold text-[#00FF88] hover:bg-white/5"
                    >
                      Ir a Descarga / Steam →
                    </a>
                  </div>
                );
              })}
            </div>
          </section>
        ) : mode === 'workshop' ? (
          /* SECCIÓN TALLER FPV */
          <section className="animate-hud-enter space-y-8">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                <Wrench className="h-4 w-4" />
                Centro Técnico & Herramientas de Banco
              </div>
              <h2 className="mt-2 text-2xl font-black text-white">
                Taller FPV · Configuradores & Firmware Oficial
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                Accesos directos verificados a las plataformas web de Betaflight, AM32, ExpressLRS, EdgeTX, ESCs y sistemas de video digital HD para configurar tus drones desde el navegador.
              </p>
            </div>

            {WORKSHOP_TOOLS.map((group) => (
              <div key={group.category} className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {group.category}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {group.items.map((tool) => (
                    <a
                      key={tool.name}
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#091124] transition duration-300 hover:-translate-y-1 hover:shadow-xl ${tool.accent}`}
                    >
                      <div>
                        <div
                          className={`relative flex h-28 w-full flex-col justify-between overflow-hidden bg-gradient-to-br p-4 ${tool.gradient}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                              {tool.badge}
                            </span>
                            <ExternalLink className="h-4 w-4 text-white/75 transition group-hover:scale-110" />
                          </div>

                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#050914]/80">
                              {tool.iconType === 'fc' ? (
                                <Cpu className="h-5 w-5" />
                              ) : tool.iconType === 'radio' ? (
                                <Radio className="h-5 w-5" />
                              ) : (
                                <Eye className="h-5 w-5" />
                              )}
                            </div>
                            <span className="font-mono text-base font-black tracking-wider text-white">
                              {tool.shortCode}
                            </span>
                          </div>
                        </div>

                        <div className="p-4">
                          <h4 className="text-base font-black text-white">{tool.name}</h4>
                          <p className="mt-0.5 text-[11px] font-bold opacity-90">{tool.tag}</p>
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{tool.desc}</p>
                        </div>
                      </div>

                      <div className="border-t border-white/10 px-4 py-3 text-xs font-extrabold text-white group-hover:text-[#00FF88]">
                        Abrir Herramienta →
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ) : mode === 'regulations' ? (
          /* MÓDULO NORMATIVIDAD */
          <section className="animate-hud-enter space-y-6">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                <Scale className="h-4 w-4" />
                Seguridad Aérea & Marco Legal Internacional
              </div>
              <h2 className="mt-2 text-2xl font-black text-white">
                Normatividad Oficial de Drones por País
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                Selecciona una bandera para consultar las reglas aeronáuticas vigentes, recomendaciones de campo y mapas oficiales de zonas restringidas.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                {regulations.map((reg) => {
                  const isSelected = selectedCountryReg === reg.country;
                  return (
                    <button
                      key={reg.id}
                      onClick={() => setSelectedCountryReg(reg.country)}
                      className={`group flex flex-col items-center justify-center gap-2 rounded-2xl border p-3.5 text-center transition-all duration-300 hover:-translate-y-1 ${
                        isSelected
                          ? 'scale-[1.03] border-[#00FF88] bg-gradient-to-b from-[#00FF88]/20 to-[#050914] shadow-[0_0_24px_rgba(0,255,136,0.3)]'
                          : 'border-white/10 bg-[#050914]/90 hover:border-[#00FF88]/50 hover:bg-[#091124]'
                      }`}
                    >
                      <div className="relative overflow-hidden rounded-md shadow-md transition-transform duration-300 group-hover:scale-110">
                        <img
                          src={`https://flagcdn.com/w80/${reg.country_code.toLowerCase()}.png`}
                          alt={reg.country}
                          className="h-9 w-14 object-cover"
                        />
                      </div>
                      <span
                        className={`line-clamp-1 text-xs font-extrabold ${
                          isSelected ? 'text-[#00FF88]' : 'text-slate-200 group-hover:text-white'
                        }`}
                      >
                        {reg.country}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeRegulation && (
              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={`https://flagcdn.com/w80/${activeRegulation.country_code.toLowerCase()}.png`}
                      alt={activeRegulation.country}
                      className="h-11 w-16 rounded-lg border border-white/20 object-cover shadow-lg"
                    />
                    <div>
                      <span className="rounded bg-[#00FF88]/15 px-2.5 py-0.5 text-xs font-bold text-[#00FF88]">
                        {activeRegulation.country}
                      </span>
                      <h3 className="mt-1 text-xl font-black text-white">
                        {activeRegulation.authority}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  {activeRegulation.summary}
                </p>

                <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-950/20 p-3.5 text-xs text-amber-200">
                  💡 <strong>Recomendación para pilotos:</strong> {activeRegulation.tips}
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <a
                    href={activeRegulation.rules_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-white/15 bg-[#050914] p-4 text-xs font-bold text-white transition hover:border-[#00FF88]/50"
                  >
                    <span>Consultar Reglamento Oficial ({activeRegulation.country})</span>
                    <ExternalLink className="h-4 w-4 text-[#00FF88]" />
                  </a>
                  <a
                    href={activeRegulation.map_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-4 text-xs font-bold text-cyan-200 transition hover:border-cyan-400"
                  >
                    <span>{activeRegulation.map_label}</span>
                    <ExternalLink className="h-4 w-4 text-cyan-400" />
                  </a>
                </div>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    ¿Cambió alguna ley o enlace en {activeRegulation.country}? Envía una nota al Admin
                  </h4>
                  <form onSubmit={handleSendRegSuggestion} className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      placeholder={
                        currentPilot
                          ? `Sugerir actualización normativa para ${activeRegulation.country}...`
                          : 'Inicia sesión para enviar sugerencias al Admin'
                      }
                      disabled={!currentPilot}
                      value={regSuggestion}
                      onChange={(e) => setRegSuggestion(e.target.value)}
                      className="flex-1 rounded-xl border border-white/15 bg-[#050914] px-3.5 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={!currentPilot || sendingRegTip}
                      className="rounded-xl bg-[#00FF88] px-4 py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f] disabled:opacity-40"
                    >
                      Enviar al Admin
                    </button>
                  </form>
                </div>
              </div>
            )}
          </section>
        ) : (
          /* VITRINA CINEMÁTICA O COMUNIDAD */
          <section className="animate-hud-enter space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                  <Sparkles className="h-4 w-4" />
                  {mode === 'cinematic'
                    ? 'Vitrina Cinemática & Long Range'
                    : 'Feed de Comunidad · Canales Oficiales y Sesiones'}
                </div>
                <h2 className="mt-2 text-2xl font-black text-white">
                  {mode === 'cinematic'
                    ? 'Producción Aérea, Chases y Exploración'
                    : 'Conecta con la Comunidad Nebula Fly'}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-slate-300">
                  {mode === 'cinematic'
                    ? 'Proyectos destacados aprobados por Admins. Vota con corazón tus favoritos para destacarlos.'
                    : 'Únete a nuestros grupos oficiales para coordinar quedadas de vuelo, resolver dudas de armado y compartir tus clips.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl border border-white/10 bg-[#050914] p-1">
                  <button
                    onClick={() => setVideoSort('popular')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      videoSort === 'popular'
                        ? 'bg-[#00FF88] text-[#050914]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🔥 Más Votados
                  </button>
                  <button
                    onClick={() => setVideoSort('recent')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      videoSort === 'recent'
                        ? 'bg-[#00FF88] text-[#050914]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🕒 Recientes
                  </button>
                </div>

                <button
                  onClick={() => {
                    if (!currentPilot) {
                      setShowAuthModal(true);
                    } else {
                      setVideoSectionType(mode === 'cinematic' ? 'cinematic' : 'comunidad');
                      setShowVideoModal(true);
                    }
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#00FF88] px-4 py-2.5 text-xs font-extrabold text-[#050914] shadow-[0_0_15px_rgba(0,255,136,0.25)] hover:bg-[#33ff9f]"
                >
                  <Plus className="h-4 w-4" />
                  {mode === 'cinematic' ? 'Enviar a Vitrina' : 'Enviar Clip a Comunidad'}
                </button>
              </div>
            </div>

            {mode === 'community' && (
              <div className="grid gap-4 md:grid-cols-3">
                <a
                  href="https://discord.gg/wUhGmvhFj"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-2xl border border-indigo-500/40 bg-gradient-to-br from-indigo-950/60 via-[#091124] to-[#050914] p-5 transition hover:-translate-y-0.5 hover:border-indigo-400"
                >
                  <div>
                    <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-indigo-300">
                      Servidor Oficial
                    </span>
                    <h3 className="mt-2 text-lg font-black text-white">Discord Nebula Fly</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Canales de voz, soporte Betaflight, quedadas y torneos.
                    </p>
                  </div>
                  <ExternalLink className="h-5 w-5 shrink-0 text-indigo-300 transition group-hover:scale-110" />
                </a>

                <a
                  href="https://t.me/nebulafly"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-2xl border border-sky-500/40 bg-gradient-to-br from-sky-950/60 via-[#091124] to-[#050914] p-5 transition hover:-translate-y-0.5 hover:border-sky-400"
                >
                  <div>
                    <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-300">
                      Chat Directo
                    </span>
                    <h3 className="mt-2 text-lg font-black text-white">Telegram Oficial</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Avisos rápidos de vuelos en el spot, clima y compra/venta FPV.
                    </p>
                  </div>
                  <Send className="h-5 w-5 shrink-0 text-sky-300 transition group-hover:scale-110" />
                </a>

                <a
                  href="https://www.instagram.com/nebulafly.fpv/"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-2xl border border-fuchsia-500/40 bg-gradient-to-br from-fuchsia-950/50 via-[#091124] to-[#050914] p-5 transition hover:-translate-y-0.5 hover:border-fuchsia-400"
                >
                  <div>
                    <span className="rounded bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-fuchsia-300">
                      @nebulafly.fpv
                    </span>
                    <h3 className="mt-2 text-lg font-black text-white">Instagram Nebula Fly</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Síguenos y etiquétanos en tus reels para destacar en la comunidad.
                    </p>
                  </div>
                  <ExternalLink className="h-5 w-5 shrink-0 text-fuchsia-300 transition group-hover:scale-110" />
                </a>
              </div>
            )}

            {currentSectionVideos.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#091124]/60 p-10 text-center">
                <Film className="mx-auto h-8 w-8 text-[#00FF88]" />
                <h3 className="mt-3 text-base font-bold text-white">
                  Aún no hay videos aprobados en esta sección
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
                  Envía tu enlace de YouTube, Instagram Reel o Drive para que un Admin lo revise y publique.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {currentSectionVideos.map((post) => {
                  const isLiked = myLikedPostIds.includes(post.id);
                  return (
                    <div
                      key={post.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:border-[#00FF88]/40"
                    >
                      <div>
                        <CleanVideoCardPreview url={post.video_url} title={post.titulo} />

                        <div className="mt-4 flex items-start justify-between gap-3">
                          <div>
                            <span className="rounded bg-[#00FF88]/15 px-2 py-0.5 text-[10px] font-bold text-[#00FF88]">
                              {post.categoria}
                            </span>
                            <h3 className="mt-1.5 text-base font-extrabold text-white">
                              {post.titulo}
                            </h3>
                            <p className="mt-1 text-xs text-slate-400">
                              Por <span className="text-slate-200">{post.pilots?.nombre_piloto}</span>{' '}
                              · {post.drone_usado}
                            </p>
                            {post.spot_nombre && (
                              <p className="mt-1 text-[11px] text-cyan-400">📍 {post.spot_nombre}</p>
                            )}
                          </div>

                          <button
                            onClick={() => handleToggleLike(post.id)}
                            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                              isLiked
                                ? 'border-rose-500/50 bg-rose-950/50 text-rose-300'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:border-rose-500/40 hover:text-rose-300'
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                            {post.likes_count || 0}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* BARRA TÁCTIL INFERIOR EN MÓVIL (4 ACCESOS + MENÚ "MÁS") */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#050914]/95 backdrop-blur-xl px-2 py-2">
        <div className="grid grid-cols-5 items-center gap-1">
          {[
            { id: 'freestyle', label: 'Liga', icon: Flame },
            { id: 'spots', label: 'Spots', icon: MapPin },
            { id: 'weather', label: 'Clima', icon: CloudSun },
            { id: 'tools', label: 'Campo', icon: Zap },
          ].map((item) => {
            const IconC = item.icon;
            const active = mode === item.id && !mobileMoreOpen;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setMode(item.id as any);
                  setMobileMoreOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-extrabold transition-all ${
                  active
                    ? 'text-[#00FF88] bg-[#00FF88]/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <IconC className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* BOTÓN "MÁS" PARA EL RESTO DE MÓDULOS */}
          <button
            onClick={() => setMobileMoreOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-extrabold transition-all ${
              mobileMoreOpen ||
              ['cinematic', 'community', 'regulations', 'workshop', 'simulators'].includes(mode)
                ? 'text-[#00FF88] bg-[#00FF88]/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="text-sm leading-none h-4 flex items-center">☰</span>
            <span>Más</span>
          </button>
        </div>
      </nav>

      {/* DRAWER / MENÚ DESPLEGABLE "MÁS" EN MÓVIL */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end animate-hud-enter"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-[#091122] border-t border-[#00FF88]/40 rounded-t-3xl p-5 pb-8 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#00FF88]">
                Módulos Nebula Fly
              </span>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-white/5"
              >
                Cerrar ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'cinematic', label: 'Cinemático', desc: 'Toma y color', icon: Film },
                { id: 'community', label: 'Comunidad', desc: 'Clips y grupos', icon: Video },
                { id: 'regulations', label: 'Normatividad', desc: 'Leyes por país', icon: Scale },
                { id: 'workshop', label: 'Taller FPV', desc: 'Betaflight / AM32', icon: Wrench },
                { id: 'simulators', label: 'Simuladores', desc: 'Entrenamiento PC', icon: Gamepad2 },
              ].map((item) => {
                const IconC = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setMode(item.id as any);
                      setMobileMoreOpen(false);
                    }}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${
                      active
                        ? 'bg-[#00FF88]/15 border-[#00FF88] text-white'
                        : 'bg-[#050914] border-white/10 text-slate-200 hover:border-[#00FF88]/40'
                    }`}
                  >
                    <div className={`p-2 rounded-xl ${active ? 'bg-[#00FF88]/20 text-[#00FF88]' : 'bg-white/5 text-slate-300'}`}>
                      <IconC className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">{item.label}</p>
                      <p className="text-[10px] text-slate-400">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERFIL UNIFICADO IRL + SIM + STORY 9:16 PRO */}
      {inspectedPilot && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="animate-hud-enter max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6 shadow-2xl">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {inspectedPilot.foto_url ? (
                  <img
                    src={inspectedPilot.foto_url}
                    alt={inspectedPilot.nombre_piloto}
                    className="h-16 w-16 rounded-full border-2 border-[#00FF88] object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#00FF88]/40 bg-[#050914] text-lg font-black text-[#00FF88]">
                    {inspectedPilot.nombre_piloto.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {inspectedPilot.tag_piloto && (
                      <span className="rounded bg-[#00FF88]/15 px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#00FF88]">
                        @{inspectedPilot.tag_piloto}
                      </span>
                    )}
                    {sortedPilotsIrl[0]?.id === inspectedPilot.id &&
                      inspectedPilot.xp_total > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black text-black">
                          <Crown className="h-3 w-3" /> #1 LÍDER IRL
                        </span>
                      )}
                  </div>
                  <h3 className="mt-1 text-2xl font-black text-white">
                    {inspectedPilot.nombre_piloto}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {inspectedPilot.estilos_vuelo || inspectedPilot.especialidad} ·{' '}
                    <span className="text-[#00FF88]">{inspectedPilot.drone_principal}</span>
                  </p>
                  {inspectedPilot.bio && (
                    <p className="mt-1 text-xs italic text-slate-400">&ldquo;{inspectedPilot.bio}&rdquo;</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const irlPos =
                      sortedPilotsIrl.findIndex((p) => p.id === inspectedPilot.id) + 1;
                    const simPos =
                      sortedPilotsSim.findIndex((p) => p.id === inspectedPilot.id) + 1;
                    const approvedIds = new Set(
                      submissions
                        .filter((s) => s.pilot_id === inspectedPilot.id && s.estado === 'aprobado')
                        .map((s) => s.challenge_id)
                    );
                    const irlList = challenges.filter(
                      (c) => (c.modo || 'irl') === 'irl' && approvedIds.has(c.id)
                    );
                    const simList = challenges.filter(
                      (c) => (c.modo || 'irl') === 'sim' && approvedIds.has(c.id)
                    );
                    const topTricks = [...irlList, ...simList]
                      .sort((a, b) => (b.xp_base || 0) - (a.xp_base || 0))
                      .map((c) => `${c.truco} (${c.tier_objetivo})`);

                    downloadPilotStoryPng(
                      inspectedPilot,
                      irlPos || 1,
                      simPos || 1,
                      irlList.length,
                      simList.length,
                      topTricks
                    );
                  }}
                  className="flex items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-950/40 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-900/50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Story 9:16 Pro
                </button>

                {currentPilot?.id === inspectedPilot.id && (
                  <button
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className="flex items-center gap-1 rounded-xl border border-[#00FF88]/40 bg-[#00FF88]/15 px-3 py-1.5 text-xs font-bold text-[#00FF88] hover:bg-[#00FF88] hover:text-[#050914]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {isEditingProfile ? 'Cancelar' : 'Editar Perfil'}
                  </button>
                )}
                <button
                  onClick={() => setInspectedPilot(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {(inspectedPilot.instagram ||
              inspectedPilot.youtube ||
              inspectedPilot.tiktok ||
              inspectedPilot.facebook ||
              inspectedPilot.website ||
              inspectedPilot.gear_setup) && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050914] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {inspectedPilot.instagram && (
                    <a
                      href={inspectedPilot.instagram}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-500/20 px-2.5 py-1 text-xs font-bold text-fuchsia-300 hover:bg-fuchsia-500/30"
                    >
                      <Link2 className="h-3.5 w-3.5" /> Instagram
                    </a>
                  )}
                  {inspectedPilot.youtube && (
                    <a
                      href={inspectedPilot.youtube}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-300 hover:bg-red-500/30"
                    >
                      <Play className="h-3.5 w-3.5" /> YouTube
                    </a>
                  )}
                  {inspectedPilot.tiktok && (
                    <a
                      href={inspectedPilot.tiktok}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-xs font-bold text-cyan-300 hover:bg-cyan-500/30"
                    >
                      <Video className="h-3.5 w-3.5" /> TikTok
                    </a>
                  )}
                  {inspectedPilot.facebook && (
                    <a
                      href={inspectedPilot.facebook}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-500/20 px-2.5 py-1 text-xs font-bold text-blue-300 hover:bg-blue-500/30"
                    >
                      <Link2 className="h-3.5 w-3.5" /> Facebook
                    </a>
                  )}
                  {inspectedPilot.website && (
                    <a
                      href={inspectedPilot.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#00FF88]/20 px-2.5 py-1 text-xs font-bold text-[#00FF88] hover:bg-[#00FF88]/30"
                    >
                      <Link2 className="h-3.5 w-3.5" /> Portafolio / Web
                    </a>
                  )}
                </div>

                {inspectedPilot.gear_setup && (
                  <span className="text-[11px] text-slate-400">
                    🎮 Gear: <strong className="text-slate-200">{inspectedPilot.gear_setup}</strong>
                  </span>
                )}
              </div>
            )}

            {isEditingProfile && currentPilot?.id === inspectedPilot.id && (
              <form
                onSubmit={handleSaveProfile}
                className="mt-4 space-y-3 rounded-xl border border-[#00FF88]/35 bg-[#050914] p-4"
              >
                <p className="text-xs font-extrabold uppercase text-[#00FF88]">
                  Personalizar Perfil, Tag & Redes Sociales
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] text-slate-400">Nombre del Piloto</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">
                      Tag / Callsign de Piloto (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. AGNNI_FPV"
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">Estilos de Vuelo</label>
                    <input
                      type="text"
                      value={editStyles}
                      onChange={(e) => setEditStyles(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">Flota de Drones</label>
                    <input
                      type="text"
                      value={editDrones}
                      onChange={(e) => setEditDrones(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">Gear (Radio / Gafas / Cámara)</label>
                    <input
                      type="text"
                      placeholder="Ej. Boxer ELRS · Goggles 3 · O4 Pro"
                      value={editGear}
                      onChange={(e) => setEditGear(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">Bio corta / Lema</label>
                    <input
                      type="text"
                      placeholder="Piloto freestyle y cinemático..."
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">
                      Link Directo de Foto (Cloudinary, Imgur, Discord...)
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={editPhoto}
                      onChange={(e) => setEditPhoto(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">Instagram URL</label>
                    <input
                      type="url"
                      placeholder="https://instagram.com/..."
                      value={editInsta}
                      onChange={(e) => setEditInsta(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">YouTube URL</label>
                    <input
                      type="url"
                      placeholder="https://youtube.com/@..."
                      value={editYoutube}
                      onChange={(e) => setEditYoutube(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">TikTok URL</label>
                    <input
                      type="url"
                      placeholder="https://tiktok.com/@..."
                      value={editTiktok}
                      onChange={(e) => setEditTiktok(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">Facebook URL</label>
                    <input
                      type="url"
                      placeholder="https://facebook.com/..."
                      value={editFacebook}
                      onChange={(e) => setEditFacebook(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">Página Web / Portafolio URL</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={editWebsite}
                      onChange={(e) => setEditWebsite(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="flex items-center gap-1.5 rounded-lg bg-[#00FF88] px-4 py-2 text-xs font-extrabold text-[#050914]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingProfile ? 'Guardando...' : 'Guardar Cambios del Perfil'}
                </button>
              </form>
            )}

            {(() => {
              const isOwnProfile = currentPilot?.id === inspectedPilot.id;
              const irlXp = inspectedPilot.xp_total || 0;
              const simXp = inspectedPilot.xp_sim || 0;
              const irlRank = getRankInfoFromXp(irlXp);
              const simRank = getRankInfoFromXp(simXp);

              const pilotSubs = submissions.filter((s) => s.pilot_id === inspectedPilot.id);
              const approvedSubIds = new Set(
                pilotSubs.filter((s) => s.estado === 'aprobado').map((s) => s.challenge_id)
              );
              const pendingSubs = pilotSubs.filter((s) => s.estado === 'pendiente');

              const activeModalChallenges = challenges.filter(
                (c) => (c.modo || 'irl') === profileLeagueView
              );
              const completedChallengesList = activeModalChallenges.filter((ch) =>
                approvedSubIds.has(ch.id)
              );
              const pendingCatalogList = activeModalChallenges.filter(
                (ch) => !approvedSubIds.has(ch.id)
              );

              const irlDoneCount = challenges.filter(
                (c) => (c.modo || 'irl') === 'irl' && approvedSubIds.has(c.id)
              ).length;
              const simDoneCount = challenges.filter(
                (c) => (c.modo || 'irl') === 'sim' && approvedSubIds.has(c.id)
              ).length;

              const pilotSpotsList = spots.filter((sp) => sp.pilot_id === inspectedPilot.id);
              const pilotFavSpotsList = spots.filter((sp) => favoriteSpotIds.includes(sp.id));
              const pilotVideosList = videoPosts.filter(
                (v) => v.pilot_id === inspectedPilot.id && (isOwnProfile || v.estado === 'aprobado')
              );
              const totalLikesReceived = pilotVideosList.reduce(
                (acc, v) => acc + (v.likes_count || 0),
                0
              );

              return (
                <div className="mt-5 space-y-5">
                  {/* TARJETAS DUALES UNIFICADAS: CAMPO REAL (IRL) + SIMULADOR (SIM) */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div
                      onClick={() => setProfileLeagueView('irl')}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        profileLeagueView === 'irl'
                          ? 'border-[#00FF88] bg-[#00FF88]/10'
                          : 'border-white/10 bg-[#050914] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase text-[#00FF88]">
                          🔥 Campo Real (IRL)
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            TIER_STYLES[irlRank.name] || TIER_STYLES.Bronze
                          }`}
                        >
                          {irlRank.name}
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-black text-white">
                        {irlXp.toLocaleString()} <span className="text-xs text-[#00FF88]">XP</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {irlDoneCount} / 60 retos · ❤️ {totalLikesReceived} votos
                      </p>
                    </div>

                    <div
                      onClick={() => setProfileLeagueView('sim')}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        profileLeagueView === 'sim'
                          ? 'border-cyan-400 bg-cyan-950/30'
                          : 'border-white/10 bg-[#050914] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase text-cyan-300">
                          🎮 Simulador FPV (SIM)
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            TIER_STYLES[simRank.name] || TIER_STYLES.Bronze
                          }`}
                        >
                          {simRank.name}
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-black text-white">
                        {simXp.toLocaleString()} <span className="text-xs text-cyan-300">XP</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">{simDoneCount} / 60 retos</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    <button
                      onClick={() => setProfileDetailTab('completed')}
                      className={`rounded-xl border p-3 text-left transition ${
                        profileDetailTab === 'completed'
                          ? 'border-[#00FF88] bg-[#00FF88]/15'
                          : 'border-white/10 bg-[#050914] hover:border-white/25'
                      }`}
                    >
                      <p className="text-[11px] text-slate-400">
                        Retos {profileLeagueView.toUpperCase()}
                      </p>
                      <p className="mt-1 text-lg font-black text-[#00FF88]">
                        {completedChallengesList.length} / {activeModalChallenges.length}
                      </p>
                    </button>

                    <button
                      onClick={() => setProfileDetailTab('spots')}
                      className={`rounded-xl border p-3 text-left transition ${
                        profileDetailTab === 'spots'
                          ? 'border-cyan-400 bg-cyan-950/30'
                          : 'border-white/10 bg-[#050914] hover:border-white/25'
                      }`}
                    >
                      <p className="text-[11px] text-slate-400">Spots Subidos</p>
                      <p className="mt-1 text-lg font-black text-cyan-400">{pilotSpotsList.length}</p>
                    </button>

                    <button
                      onClick={() => setProfileDetailTab('videos')}
                      className={`rounded-xl border p-3 text-left transition ${
                        profileDetailTab === 'videos'
                          ? 'border-violet-400 bg-violet-950/30'
                          : 'border-white/10 bg-[#050914] hover:border-white/25'
                      }`}
                    >
                      <p className="text-[11px] text-slate-400">Videos Compartidos</p>
                      <p className="mt-1 text-lg font-black text-violet-400">
                        {pilotVideosList.length}
                      </p>
                    </button>

                    {isOwnProfile && (
                      <>
                        <button
                          onClick={() => setProfileDetailTab('pending_catalog')}
                          className={`rounded-xl border p-3 text-left transition ${
                            profileDetailTab === 'pending_catalog'
                              ? 'border-slate-300 bg-white/10'
                              : 'border-white/10 bg-[#050914] hover:border-white/25'
                          }`}
                        >
                          <p className="text-[11px] text-slate-400">
                            🔒 Pendientes ({profileLeagueView.toUpperCase()})
                          </p>
                          <p className="mt-1 text-lg font-black text-slate-200">
                            {pendingCatalogList.length}
                          </p>
                        </button>

                        <button
                          onClick={() => setProfileDetailTab('in_review')}
                          className={`rounded-xl border p-3 text-left transition ${
                            profileDetailTab === 'in_review'
                              ? 'border-amber-400 bg-amber-950/30'
                              : 'border-white/10 bg-[#050914] hover:border-white/25'
                          }`}
                        >
                          <p className="text-[11px] text-slate-400">🔒 Enviados a Evaluar</p>
                          <p className="mt-1 text-lg font-black text-amber-400">
                            {pendingSubs.length}
                          </p>
                        </button>

                        <button
                          onClick={() => setProfileDetailTab('favorites')}
                          className={`rounded-xl border p-3 text-left transition ${
                            profileDetailTab === 'favorites'
                              ? 'border-amber-300 bg-amber-950/30'
                              : 'border-white/10 bg-[#050914] hover:border-white/25'
                          }`}
                        >
                          <p className="text-[11px] text-slate-400">🔒 Spots Favoritos</p>
                          <p className="mt-1 text-lg font-black text-amber-300">
                            {pilotFavSpotsList.length}
                          </p>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#050914] p-4">
                    {profileDetailTab === 'completed' && (
                      <div>
                        <div className="mb-2.5 flex items-center justify-between">
                          <h4 className="text-xs font-extrabold uppercase text-[#00FF88]">
                            Ejercicios Completados {profileLeagueView.toUpperCase()} (
                            {completedChallengesList.length})
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            Toca uno para verlo en el Catálogo →
                          </span>
                        </div>
                        {completedChallengesList.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            Aún no tienes ejercicios completados en esta modalidad.
                          </p>
                        ) : (
                          <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                            {completedChallengesList.map((c) => {
                              const thumb = getYoutubeThumbnail(c.video_referencia);
                              return (
                                <button
                                  key={c.id}
                                  onClick={() =>
                                    handleJumpToChallengeFromProfile(c.id, profileLeagueView)
                                  }
                                  className="group flex items-center gap-2.5 rounded-xl border border-[#00FF88]/30 bg-[#00FF88]/10 p-2 text-left transition hover:border-[#00FF88] hover:bg-[#00FF88]/20"
                                >
                                  {thumb && (
                                    <img
                                      src={thumb}
                                      alt={c.truco}
                                      className="h-10 w-16 shrink-0 rounded-lg object-cover"
                                    />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-extrabold text-white group-hover:text-[#00FF88]">
                                      {c.id} · {c.truco}
                                    </p>
                                    <p className="text-[10px] text-slate-300">
                                      {c.tier_objetivo} · +{getEffectiveChallengeXp(c)} XP
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {isOwnProfile && profileDetailTab === 'pending_catalog' && (
                      <div>
                        <div className="mb-2.5 flex items-center justify-between">
                          <h4 className="text-xs font-extrabold uppercase text-slate-300">
                            Ejercicios Pendientes {profileLeagueView.toUpperCase()} (
                            {pendingCatalogList.length})
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            Toca uno para practicarlo / entregarlo →
                          </span>
                        </div>
                        <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                          {pendingCatalogList.map((c) => {
                            const thumb = getYoutubeThumbnail(c.video_referencia);
                            return (
                              <button
                                key={c.id}
                                onClick={() =>
                                  handleJumpToChallengeFromProfile(c.id, profileLeagueView)
                                }
                                className="group flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#091124] p-2 text-left transition hover:border-[#00FF88]/50"
                              >
                                {thumb && (
                                  <img
                                    src={thumb}
                                    alt={c.truco}
                                    className="h-10 w-16 shrink-0 rounded-lg object-cover opacity-80 group-hover:opacity-100"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-white group-hover:text-[#00FF88]">
                                    {c.id} · {c.truco}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {c.tier_objetivo} · +{getEffectiveChallengeXp(c)} XP
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {isOwnProfile && profileDetailTab === 'in_review' && (
                      <div>
                        <h4 className="mb-2.5 text-xs font-extrabold uppercase text-amber-400">
                          Entregas en Revisión por Admin ({pendingSubs.length})
                        </h4>
                        {pendingSubs.length === 0 ? (
                          <p className="text-xs text-slate-400">No tienes clips pendientes de revisión.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {pendingSubs.map((s) => {
                              const ch = challenges.find((c) => c.id === s.challenge_id);
                              return (
                                <div
                                  key={s.id}
                                  className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                                >
                                  <span>
                                    {s.challenge_id} · {ch?.truco}
                                  </span>
                                  <span className="text-amber-300">En revisión</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {profileDetailTab === 'spots' && (
                      <div>
                        <h4 className="mb-2.5 text-xs font-extrabold uppercase text-cyan-400">
                          Spots Subidos por {inspectedPilot.nombre_piloto} ({pilotSpotsList.length})
                        </h4>
                        {pilotSpotsList.length === 0 ? (
                          <p className="text-xs text-slate-400">Aún no ha registrado spots en el mapa.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {pilotSpotsList.map((sp) => (
                              <div
                                key={sp.id}
                                className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                              >
                                <span className="font-bold text-white">{sp.nombre}</span>
                                <span className="text-cyan-300">
                                  {sp.municipio || sp.ciudad}, {sp.pais}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {isOwnProfile && profileDetailTab === 'favorites' && (
                      <div>
                        <h4 className="mb-2.5 text-xs font-extrabold uppercase text-amber-300">
                          Mis Spots Favoritos / Por Visitar ({pilotFavSpotsList.length})
                        </h4>
                        {pilotFavSpotsList.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            Marca spots con el ícono de marcador en la pestaña Spots para guardarlos aquí.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {pilotFavSpotsList.map((sp) => (
                              <div
                                key={sp.id}
                                className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                              >
                                <span className="font-bold text-white">{sp.nombre}</span>
                                <span className="text-amber-300">
                                  {sp.municipio || sp.ciudad}, {sp.pais}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {profileDetailTab === 'videos' && (
                      <div>
                        <h4 className="mb-2.5 text-xs font-extrabold uppercase text-violet-400">
                          Videos Compartidos ({pilotVideosList.length})
                        </h4>
                        {pilotVideosList.length === 0 ? (
                          <p className="text-xs text-slate-400">Aún no ha compartido videos.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {pilotVideosList.map((v) => (
                              <div
                                key={v.id}
                                className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs"
                              >
                                <span className="truncate font-bold text-white">{v.titulo}</span>
                                <span className="shrink-0 text-rose-300">
                                  ❤️ {v.likes_count || 0} {isOwnProfile ? `· ${v.estado}` : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {generatedCode && currentPilot?.role === 'admin' && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#091124] p-6 text-white space-y-3">
            <p>{authText.generated}</p><p className="break-all font-mono select-all">{generatedCode}</p>
            <button className="mr-4 text-emerald-300" onClick={async () => { try { await navigator.clipboard.writeText(generatedCode); alert(authText.copied); } catch { alert(authText.failure); } }}>{authText.copy}</button>
            <button onClick={() => setGeneratedCode('')}>{authText.dismiss}</button>
          </div>
        </div>
      )}
      {showAuthModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="animate-hud-enter w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-white">{profileRequired ? authText.complete : authText.title}</h3>
              <button type="button" className="text-xs text-emerald-300" onClick={() => setAuthLang(authLang === 'es' ? 'en' : 'es')}>{authLang === 'es' ? 'EN' : 'ES'}</button>
              <button disabled={authLoading} onClick={() => { setShowAuthModal(false); setClaimCode(''); }} className="text-slate-400"><X className="h-5 w-5" /></button>
            </div>
            {!profileRequired && <div className="mt-4 grid grid-cols-3 rounded-xl bg-[#050914] p-1">
              {(['login', 'register', 'reset'] as const).map(tab => <button key={tab} disabled={authLoading} onClick={() => { setAuthTab(tab); setAuthError(''); setAuthSuccess(''); }} className={`rounded-lg py-1.5 text-xs font-bold ${authTab === tab ? 'bg-[#00FF88] text-[#050914]' : 'text-slate-400'}`}>{authText[tab]}</button>)}
            </div>}
            <form onSubmit={handleAuth} className="mt-4 space-y-3">
              {!profileRequired ? <>
                <label className="text-xs text-slate-400">{authText.email}</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white" />
                {authTab !== 'reset' && <><label className="text-xs text-slate-400">{authText.password}</label><input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white" /></>}
              </> : <>
                <select disabled={authLoading} value={recoveringPilot ? 'recover' : 'new'} onChange={e => { setRecoveringPilot(e.target.value === 'recover'); setClaimCode(''); setAuthError(''); }} className="w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white"><option value="new">{authText.new}</option><option value="recover">{authText.recover}</option></select>
                {recoveringPilot ? <input type="text" required minLength={64} maxLength={64} pattern="[0-9a-fA-F]{64}" autoComplete="off" spellCheck={false} placeholder={authText.code} value={claimCode} onChange={e => setClaimCode(e.target.value.trim())} className="w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white" /> : (
                    <div className="space-y-2 rounded-xl border border-white/10 bg-[#050914] p-3">
                      <input
                        type="text"
                        required maxLength={80}
                        placeholder={authText.name}
                        value={newPilotName}
                        onChange={(e) => setNewPilotName(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder={authText.tag}
                        value={newPilotTag}
                        onChange={(e) => setNewPilotTag(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder={authText.drone}
                        value={newPilotDrone}
                        onChange={(e) => setNewPilotDrone(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="url"
                        placeholder={authText.instagram}
                        value={newPilotInsta}
                        onChange={(e) => setNewPilotInsta(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-2 text-xs text-white"
                      />
                    </div>
                )}
                <button type="button" disabled={authLoading} onClick={handleLogout} className="text-xs text-slate-400">{authText.signout}</button>
              </>}
              {authError && <div role="alert" className="rounded-lg bg-red-950/50 p-2.5 text-xs text-red-300">{authError}</div>}
              {authSuccess && <div role="status" className="rounded-lg bg-emerald-950/60 p-2.5 text-xs text-[#00FF88]">{authSuccess}</div>}
              <button type="submit" disabled={authLoading} className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] disabled:opacity-50">{authLoading ? authText.busy : profileRequired ? authText.complete : authText[authTab]}</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ACTUALIZAR CONTRASEÑA */}
      {showUpdatePasswordModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6">
            <div className="flex items-center gap-2 text-[#00FF88]">
              <KeyRound className="h-5 w-5" />
              <h3 className="text-base font-extrabold text-white">Nueva Contraseña</h3>
            </div>
            <form onSubmit={handleConfirmNewPassword} className="mt-4 space-y-3">
              <input
                type="password"
                required
                minLength={6}
                placeholder="Escribe tu nueva contraseña (mín. 6 caracteres)"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#00FF88] py-2 text-xs font-extrabold text-[#050914]"
              >
                Guardar Nueva Contraseña
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ENTREGAR RETO */}
      {submitChallenge && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#00FF88]">
                {submitChallenge.id} · +{getEffectiveChallengeXp(submitChallenge)} XP
              </span>
              <button
                onClick={() => setSubmitChallenge(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mt-1 text-lg font-extrabold text-white">{submitChallenge.truco}</h3>
            <p className="mt-1 text-xs text-slate-400">{submitChallenge.descripcion}</p>

            <form onSubmit={handleChallengeSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-xs text-slate-300">
                  Link del Clip (YouTube, Instagram Reel o Google Drive)
                </label>
                <input
                  type="url"
                  required
                  value={clipUrl}
                  onChange={(e) => setClipUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-300">Notas para el Admin (opcional)</label>
                <input
                  type="text"
                  value={clipNotes}
                  onChange={(e) => setClipNotes(e.target.value)}
                  placeholder="Ej. Grabado en 5” con GoPro Hero 11"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] hover:bg-[#33ff9f]"
              >
                {submitting ? 'Enviando...' : 'Enviar Clip a Evaluación'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CREAR / EDITAR SPOT */}
      {showSpotModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">
                {editingSpotId ? 'Editar Spot FPV' : 'Registrar Nuevo Spot FPV'}
              </h3>
              <button
                onClick={() => {
                  setShowSpotModal(false);
                  setEditingSpotId(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {selectedCoords && (
              <p className="mt-1 text-xs text-[#00FF88]">
                📍 Coordenadas: {selectedCoords.lat}, {selectedCoords.lng} (haz clic en el mapa si deseas mover el pin)
              </p>
            )}

            <form onSubmit={handleSaveSpot} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Nombre del Spot (ej. Ex-Hacienda / Parque La Marquesa)"
                value={spotName}
                onChange={(e) => setSpotName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="País (ej. México)"
                  value={spotCountry}
                  onChange={(e) => setSpotCountry(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Estado / Región"
                  value={spotCity}
                  onChange={(e) => setSpotCity(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Municipio / Alcaldía"
                  value={spotMunicipio}
                  onChange={(e) => setSpotMunicipio(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">Modalidad de Vuelo</label>
                  <select
                    value={spotType}
                    onChange={(e) => setSpotType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                  >
                    <option value="Freestyle / Bando">Freestyle / Bando</option>
                    <option value="Cinemático / Montaña">Cinemático / Montaña</option>
                    <option value="Parque / Práctica">Parque / Práctica</option>
                    <option value="Tiny Whoop / Indoor">Tiny Whoop / Indoor</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Nivel de Riesgo</label>
                  <select
                    value={spotRisk}
                    onChange={(e) => setSpotRisk(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                  >
                    <option value="Bajo">Riesgo Bajo</option>
                    <option value="Medio">Riesgo Medio</option>
                    <option value="Alto">Riesgo Alto</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">Tipo de Acceso</label>
                  <select
                    value={spotAccess}
                    onChange={(e) => setSpotAccess(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Libre / Público">Libre / Público</option>
                    <option value="Con Permiso">Con Permiso</option>
                    <option value="Discreto / Bando">Discreto / Bando</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Interferencia RF</label>
                  <select
                    value={spotRf}
                    onChange={(e) => setSpotRf(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Limpia (Baja)">Limpia (Baja)</option>
                    <option value="Moderada">Moderada</option>
                    <option value="Alta (WiFi/Antenas)">Alta (Antenas)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Mejor Horario</label>
                  <select
                    value={spotSchedule}
                    onChange={(e) => setSpotSchedule(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Cualquier hora">Cualquier hora</option>
                    <option value="Mañana (7am-11am)">Mañana (7-11am)</option>
                    <option value="Atardecer / Golden Hour">Golden Hour</option>
                    <option value="Fines de semana">Fines de semana</option>
                  </select>
                </div>
              </div>

              <textarea
                required
                rows={3}
                placeholder="Describe el spot, obstáculos, seguridad, dónde estacionar y tips de VTX..."
                value={spotDesc}
                onChange={(e) => setSpotDesc(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] hover:bg-[#33ff9f]"
              >
                {editingSpotId ? 'Guardar Cambios del Spot' : 'Publicar Spot en el Mapa'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: SUBIR VIDEO */}
      {showVideoModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">
                {videoSectionType === 'cinematic'
                  ? 'Enviar Video a Vitrina Cinemática'
                  : 'Compartir Video en Comunidad'}
              </h3>
              <button
                onClick={() => setShowVideoModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Tu publicación pasará por aprobación rápida de un Admin antes de hacerse pública.
            </p>

            <form onSubmit={handleCreateVideoPost} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Título del vuelo o sesión"
                value={cineTitle}
                onChange={(e) => setCineTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
              />
              <input
                type="url"
                required
                placeholder="Link de YouTube, Instagram Reel o Drive"
                value={cineUrl}
                onChange={(e) => setCineUrl(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cineCat}
                  onChange={(e) => setCineCat(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                >
                  {videoSectionType === 'cinematic' ? (
                    <>
                      <option value="Montaña & Naturaleza">Montaña & Naturaleza</option>
                      <option value="Chase & Acción">Chase & Acción</option>
                      <option value="Long Range">Long Range</option>
                      <option value="Cinewhoop Comercial">Cinewhoop Comercial</option>
                    </>
                  ) : (
                    <>
                      <option value="Sesión en Spot">Sesión en Spot</option>
                      <option value="Freestyle Raw">Freestyle Raw</option>
                      <option value="Crash & Rescate">Crash & Rescate</option>
                      <option value="Review / Setup">Review / Setup</option>
                    </>
                  )}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Drone (ej. 5” O3 / Avata 2)"
                  value={cineDrone}
                  onChange={(e) => setCineDrone(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Nombre del Spot (opcional)"
                value={cineSpot}
                onChange={(e) => setCineSpot(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] hover:bg-[#33ff9f]"
              >
                Enviar a Revisión de Admin
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}