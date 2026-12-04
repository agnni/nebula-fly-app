'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import type { User as AuthUser } from '@supabase/supabase-js';
import dynamic from 'next/dynamic';
import NextImage from 'next/image';
import { useBrowserReady } from './lib/useBrowserReady';
import { supabase } from './lib/supabase';
import { useLanguage } from './components/LanguageProvider';
import LanguageSelector from './components/LanguageSelector';
import type { SpotItem } from './components/SpotMap';
import WeatherPreFlight from './components/WeatherPreFlight';
import FieldTools from './components/FieldTools';
import WorkshopKnowledge from './components/WorkshopKnowledge';
import WorkshopHub, { type WorkshopTab } from './components/WorkshopHub';
import EngineeringLab from './components/EngineeringLab';
import AcademyAdmin from './components/AcademyAdmin';
import PilotAccountAdmin from './components/PilotAccountAdmin';
import { getAcademyCoverSources, getAcademyResources, isHttpsUrl, type AcademyResource } from './lib/academy';
import { GraduationCap } from 'lucide-react';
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

function TacticalMapLoading() {
  const { translateUi } = useLanguage();
  return (
    <div className="flex h-[470px] items-center justify-center rounded-2xl border border-sky-400/15 bg-[#091124] text-xs text-slate-400">
      {translateUi('Cargando mapa táctico...')}
    </div>
  );
}

const SpotMap = dynamic(() => import('./components/SpotMap'), {
  ssr: false,
  loading: TacticalMapLoading,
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
  avatar_url?: string | null;
  avatar?: string | null;
  imagen_url?: string | null;
  photo_url?: string | null;
  bio?: string | null;
  gear_setup?: string | null;
  instagram?: string | null;
  instagram_url?: string | null;
  youtube?: string | null;
  youtube_url?: string | null;
  tiktok?: string | null;
  tiktok_url?: string | null;
  facebook?: string | null;
  facebook_url?: string | null;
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

const ACADEMY_COLORS: Record<string, { accent: string; gradient: string }> = {
  amber: { accent: 'border-amber-400/40 text-amber-300', gradient: 'from-amber-500/25 via-yellow-500/10 to-[#050914]' },
  red: { accent: 'border-red-400/40 text-red-300', gradient: 'from-red-500/25 via-rose-500/10 to-[#050914]' },
  cyan: { accent: 'border-cyan-400/40 text-cyan-300', gradient: 'from-cyan-500/25 via-sky-500/10 to-[#050914]' },
  emerald: { accent: 'border-emerald-400/40 text-emerald-300', gradient: 'from-emerald-500/25 via-teal-500/10 to-[#050914]' },
  violet: { accent: 'border-violet-400/40 text-violet-300', gradient: 'from-violet-500/25 via-purple-500/10 to-[#050914]' },
  rose: { accent: 'border-rose-400/40 text-rose-300', gradient: 'from-rose-500/25 via-pink-500/10 to-[#050914]' },
  sky: { accent: 'border-sky-400/40 text-sky-300', gradient: 'from-sky-500/25 via-blue-500/10 to-[#050914]' },
  indigo: { accent: 'border-indigo-400/40 text-indigo-300', gradient: 'from-indigo-500/25 via-purple-500/10 to-[#050914]' },
  yellow: { accent: 'border-yellow-400/40 text-yellow-300', gradient: 'from-yellow-500/25 via-amber-500/10 to-[#050914]' },
  neon: { accent: 'border-[#00FF88]/40 text-[#00FF88]', gradient: 'from-[#00FF88]/25 via-teal-500/10 to-[#050914]' },
};
function academyColors(color: string) { return ACADEMY_COLORS[color === 'emerald' ? 'neon' : color] ?? ACADEMY_COLORS.neon; }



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
    <NextImage
      width={480} height={270} unoptimized loading="eager"
      src={covers[idx]}
      referrerPolicy="no-referrer"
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
  const { translateUi } = useLanguage();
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
        <NextImage
          width={480} height={360} unoptimized loading="eager"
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
          {isInstagram ? 'Instagram Reel' : translateUi("Clip Externo / Drive")}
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
            <span className="mt-0.5 text-[11px] text-slate-400">{translateUi("Abrir video en reproductor")}</span>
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
  topTricks: string[],
  translateUi: (source: string) => string,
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

  const socialTags: string[] = [];
  const igHandle = extractHandle(pilot.instagram_url || pilot.instagram);
  const ytHandle = extractHandle(pilot.youtube_url || pilot.youtube);
  const ttHandle = extractHandle(pilot.tiktok_url || pilot.tiktok);
  const fbHandle = extractHandle(pilot.facebook_url || pilot.facebook);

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
    pilot.foto_url ||
    pilot.avatar_url ||
    pilot.avatar ||
    pilot.imagen_url ||
    pilot.photo_url;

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
    ctx.fillText(translateUi('👑 #1 LÍDER DE LIGA'), infoX + 16, cardY + 177);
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
  ctx.fillText(translateUi('🔥 LIGA IRL (CAMPO)'), leftColX + 28, colY + 48);

  ctx.fillStyle = irlRank.hex;
  ctx.font = '900 42px sans-serif';
  ctx.fillText(`#${irlPos} · ${irlRank.name.toUpperCase()}`, leftColX + 28, colY + 106);

  ctx.fillStyle = '#00FF88';
  ctx.font = '900 48px sans-serif';
  ctx.fillText(`${irlXp.toLocaleString()} XP`, leftColX + 28, colY + 174);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px monospace';
  ctx.fillText(`${irlDone} / 60 ${translateUi('TRUCOS')}`, leftColX + 28, colY + 222);

  const irlPct = Math.min(1, irlXp / irlRank.nextXp);
  roundRect(leftColX + 28, colY + 252, colW - 56, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  roundRect(leftColX + 28, colY + 252, Math.max(18, Math.round((colW - 56) * irlPct)), 16, 8);
  ctx.fillStyle = irlRank.hex;
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px monospace';
  ctx.fillText(`${translateUi('META:')} ${irlRank.nextXp.toLocaleString()} XP`, leftColX + 28, colY + 300);

  // SIM
  roundRect(rightColX, colY, colW, colH, 26);
  ctx.fillStyle = 'rgba(11, 20, 40, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 20px monospace';
  ctx.fillText(translateUi('🎮 LIGA SIMULADOR'), rightColX + 28, colY + 48);

  ctx.fillStyle = simRank.hex;
  ctx.font = '900 42px sans-serif';
  ctx.fillText(`#${simPos} · ${simRank.name.toUpperCase()}`, rightColX + 28, colY + 106);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 48px sans-serif';
  ctx.fillText(`${simXp.toLocaleString()} XP`, rightColX + 28, colY + 174);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px monospace';
  ctx.fillText(`${simDone} / 60 ${translateUi('TRUCOS')}`, rightColX + 28, colY + 222);

  const simPct = Math.min(1, simXp / simRank.nextXp);
  roundRect(rightColX + 28, colY + 252, colW - 56, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  roundRect(rightColX + 28, colY + 252, Math.max(18, Math.round((colW - 56) * simPct)), 16, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px monospace';
  ctx.fillText(`${translateUi('META:')} ${simRank.nextXp.toLocaleString()} XP`, rightColX + 28, colY + 300);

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
  ctx.fillText(translateUi('🚁 FLOTA & GEAR PRINCIPAL'), leftColX + 32, fleetY + 48);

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
  ctx.fillText(translateUi('⚡ TRUCOS DOMINADOS DESTACADOS'), leftColX + 32, tricksY + 50);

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
  ctx.fillText(translateUi('RANKING OFICIAL · ÚNETE A LA LIGA'), cardX + cardW - 48, cardY + cardH - 55);

  const link = document.createElement('a');
  link.download = `NebulaFly_${pilot.tag_piloto || pilot.nombre_piloto}_Card.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

const ADMIN_SECTORS = ['league', 'cinematic', 'pilots', 'regulations', 'academy'] as const;
type AdminSector = typeof ADMIN_SECTORS[number];
type AdminNavigation = { userId: string; sector: AdminSector };
const ADMIN_NAVIGATION_KEY = 'nebula.admin.navigation.v1';

function readAdminNavigation(): AdminNavigation | null {
  try {
    const value = sessionStorage.getItem(ADMIN_NAVIGATION_KEY);
    if (!value) return null;
    const entry: Partial<AdminNavigation> | null = JSON.parse(value);
    if (typeof entry?.userId === 'string' && entry.sector && ADMIN_SECTORS.includes(entry.sector)) {
      return { userId: entry.userId, sector: entry.sector };
    }
  } catch { /* Navigation remains available without browser storage. */ }
  return null;
}

function writeAdminNavigation(navigation: AdminNavigation | null) {
  try {
    if (navigation) sessionStorage.setItem(ADMIN_NAVIGATION_KEY, JSON.stringify(navigation));
    else sessionStorage.removeItem(ADMIN_NAVIGATION_KEY);
  } catch { /* Navigation remains available without browser storage. */ }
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
    | 'tools'
  >('freestyle');
  const [adminSector, setAdminSector] = useState<AdminSector>('league');
  const [academyTab, setAcademyTab] = useState<WorkshopTab>('workshop');
  const [academyResources, setAcademyResources] = useState<AcademyResource[]>([]);
  const [academyStatus, setAcademyStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [academyRetry, setAcademyRetry] = useState(0);
  const refreshAcademy = () => {
    setAcademyStatus('loading');
    setAcademyRetry(retry => retry + 1);
  };
  useEffect(() => {
    if (mode !== 'workshop') return;
    let active = true;
    getAcademyResources(true).then(rows => {
      if (active) { setAcademyResources(rows); setAcademyStatus('ready'); }
    }).catch(() => { if (active) setAcademyStatus('error'); });
    return () => { active = false; };
  }, [mode, academyRetry]);
  const academySimulators = academyResources.filter(r => r.resource_type === 'simulator' && isHttpsUrl(r.external_url)).map(r => ({
    id: r.id, name: r.title, focus: r.subtitle, desc: r.description, platform: r.platform, url: r.external_url,
    covers: r.cover_url && isHttpsUrl(r.cover_url) ? [r.cover_url] : [], ...academyColors(r.accent_color),
  }));
  const academyGroups = Array.from(new Set(academyResources.filter(r => r.resource_type === 'configurator' && isHttpsUrl(r.external_url)).map(r => r.category || 'Otros'))).map(category => ({
    category, items: academyResources.filter(r => r.resource_type === 'configurator' && isHttpsUrl(r.external_url) && (r.category || 'Otros') === category).map(r => ({
      id: r.id, name: r.title, tag: r.subtitle, desc: r.description, url: r.external_url, badge: r.badge,
      covers: getAcademyCoverSources(r),
      shortCode: r.short_code, iconType: r.icon_type, showTechnical: r.show_technical, ...academyColors(r.accent_color),
    })),
  }));

  const [navigationReady, setNavigationReady] = useState(false);
  const browserReady = useBrowserReady();
  if (browserReady && !navigationReady) {
    try {
      const saved = localStorage.getItem('nebula.navigation.v1');
      const allowed = ['freestyle','cinematic','spots','weather','community','regulations','workshop','tools'];
      if (saved === 'simulators') { setMode('workshop'); setAcademyTab('simulators'); }
      else if (saved && allowed.includes(saved)) {
        setMode(saved as typeof mode);
        const savedTab = localStorage.getItem('nebula.academy.tab.v1');
        if (savedTab === 'workshop' || savedTab === 'simulators' || savedTab === 'calculators' || savedTab === 'learning' || savedTab === 'components') setAcademyTab(savedTab);
      }
    } catch { /* Storage unavailable */ }
    setNavigationReady(true);
  }
  useEffect(() => {
    if (!navigationReady) return;
    try { localStorage.setItem('nebula.navigation.v1', mode); } catch { /* Storage unavailable */ }
  }, [mode, navigationReady]);
  useEffect(() => {
    if (!navigationReady) return;
    try { localStorage.setItem('nebula.academy.tab.v1', academyTab); } catch { /* Storage unavailable */ }
  }, [academyTab, navigationReady]);
  const [pinReset, setPinReset] = useState(0);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [leagueMode, setLeagueMode] = useState<'irl' | 'sim'>('irl');
  const [activeTab, setActiveTab] = useState<
    'ranking' | 'challenges' | 'ranks_info'
  >('ranking');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [highlightedChallengeId, setHighlightedChallengeId] = useState<string | null>(null);
  const [videoSort, setVideoSort] = useState<'popular' | 'recent'>('popular');

  const [pilotSearch, setPilotSearch] = useState<string>('');
  const [pilotRankFilter, setPilotRankFilter] = useState<string>('ALL');

  const [regulations, setRegulations] = useState<RegulationItem[]>([]);
  const [regulationsStatus, setRegulationsStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const regulationsRequest = useRef(0);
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

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [currentPilot, setCurrentPilot] = useState<Pilot | null>(null);
  const [adminForUserId, setAdminForUserId] = useState<string | null>(null);
  const [verifiedAdminUserId, setVerifiedAdminUserId] = useState<string | null>(null);
  const [adminSessionVersion, setAdminSessionVersion] = useState(0);
  const adminButtonRef = useRef<HTMLButtonElement>(null);
  const adminHeadingRef = useRef<HTMLHeadingElement>(null);
  const adminCandidateUserId = currentPilot?.role === 'admin' && currentPilot.auth_user_id === currentUser?.id
    ? currentPilot.auth_user_id
    : null;
  const canUseAdmin = adminCandidateUserId !== null && verifiedAdminUserId === adminCandidateUserId;
  const adminOpen = canUseAdmin && adminForUserId === adminCandidateUserId;
  const authUserId = currentUser?.id;
  const clearAdminSession = useCallback(() => {
    writeAdminNavigation(null);
    setAdminForUserId(null);
    setAdminSector('league');
    setVerifiedAdminUserId(null);
  }, []);

  useEffect(() => {
    if (!authUserId) return;
    let active = true;
    let latest = 0;
    const verify = async () => {
      const request = ++latest;
      try {
        const [identity, authorization] = await Promise.all([
          supabase.auth.getUser(), supabase.rpc('nebula_admin_access'),
        ]);
        if (!active || latest !== request) return;
        if (identity.error || identity.data.user?.id !== authUserId || authorization.error || authorization.data !== true) {
          clearAdminSession();
          return;
        }
        const saved = readAdminNavigation();
        if (saved?.userId === authUserId) {
          setAdminSector(saved.sector);
          setAdminForUserId(authUserId);
        } else if (saved) {
          writeAdminNavigation(null);
        }
        setVerifiedAdminUserId(authUserId);
      } catch {
        if (active && latest === request) clearAdminSession();
      }
    };
    const verifyVisible = () => {
      if (document.visibilityState === 'visible') void verify();
    };
    void verify();
    window.addEventListener('focus', verifyVisible);
    document.addEventListener('visibilitychange', verifyVisible);
    const timer = window.setInterval(verifyVisible, 30_000);
    return () => {
      active = false;
      window.removeEventListener('focus', verifyVisible);
      document.removeEventListener('visibilitychange', verifyVisible);
      window.clearInterval(timer);
    };
  }, [authUserId, adminSessionVersion, clearAdminSession]);

  useEffect(() => {
    if (adminOpen) adminHeadingRef.current?.focus();
  }, [adminOpen]);

  const leaveAdmin = () => {
    writeAdminNavigation(null);
    setAdminForUserId(null);
    if (mode === 'workshop') refreshAcademy();
  };

  const toggleAdmin = () => {
    if (!canUseAdmin) return;
    if (adminOpen) {
      leaveAdmin();
      adminButtonRef.current?.focus();
    } else {
      setMobileMoreOpen(false);
      writeAdminNavigation({ userId: adminCandidateUserId, sector: adminSector });
      setAdminForUserId(adminCandidateUserId);
    }
  };

  const selectAdminSector = (sector: AdminSector) => {
    if (!adminOpen) return;
    setAdminSector(sector);
    writeAdminNavigation({ userId: adminCandidateUserId, sector });
  };

  const navigateToModule = (nextMode: typeof mode) => {
    if (adminOpen) leaveAdmin();
    if (nextMode === 'workshop' && mode !== nextMode) setAcademyStatus('loading');
    setMode(nextMode);
    setMobileMoreOpen(false);
  };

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
  const { lang, dict, translateUi, formatUi } = useLanguage();
  const authText = dict.auth;
  const [profileAction, setProfileAction] = useState<'new' | 'recover' | 'request'>('new');
  const [claimCode, setClaimCode] = useState('');
  const [historicalPilotId, setHistoricalPilotId] = useState('');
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
  const [mapCenter, setMapCenter] = useState<[number, number]>([20, 0]);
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
  const [spotCountry, setSpotCountry] = useState('');
  const [spotCity, setSpotCity] = useState('');
  const [spotMunicipio, setSpotMunicipio] = useState('');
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

  const loadRegulations = useCallback(async () => {
    const request = ++regulationsRequest.current;
    try {
      const { data, error } = await supabase.from('regulations').select('*').order('orden', { ascending: true });
      if (request !== regulationsRequest.current) return;
      if (error) {
        setRegulationsStatus('error');
      } else {
        setRegulations(data ?? []);
        setRegulationsStatus('ready');
      }
    } catch {
      if (request === regulationsRequest.current) setRegulationsStatus('error');
    }
  }, []);

  const reloadRegulations = () => {
    setRegulationsStatus('loading');
    return loadRegulations();
  };

  const loadAllData = useCallback(async (initialSession?: Awaited<ReturnType<typeof supabase.auth.getSession>>) => {
    const [
      pilotsRes,
      challengesRes,
      spotsRes,
      commentsRes,
      cineRes,
      subsRes,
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
      supabase
        .from('regulation_feedback')
        .select('*, pilots(nombre_piloto)')
        .order('created_at', { ascending: false }),
      initialSession ?? supabase.auth.getSession(),
      loadRegulations(),
    ]);

    const loadedPilots = pilotsRes.data || [];
    setPilots(loadedPilots);
    if (loadedPilots.length > 0) {
      setFieldPilotId(previous => previous || loadedPilots[0].id);
    }
    if (challengesRes.data) setChallenges(challengesRes.data);
    if (spotsRes.data) setSpots(spotsRes.data);
    if (commentsRes.data) setSpotComments(commentsRes.data);
    if (cineRes.data) setVideoPosts(cineRes.data);
    if (subsRes.data) setSubmissions(subsRes.data);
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
  }, [loadRegulations, setShowAuthModal]);

  const refreshAllData = () => {
    setLoading(true);
    setRegulationsStatus('loading');
    return loadAllData();
  };

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(session => {
      if (active) return loadAllData(session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setShowUpdatePasswordModal(true);
      }
      if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session)) {
        clearAdminSession();
        setCurrentUser(null);
        setCurrentPilot(null);
      } else if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        const user = session.user;
        const saved = readAdminNavigation();
        if (saved && saved.userId !== user.id) clearAdminSession();
        setCurrentUser(user);
        if (event === 'TOKEN_REFRESHED') setAdminSessionVersion(version => version + 1);
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [clearAdminSession, loadAllData]);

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
      alert(translateUi("Error al guardar perfil: ") + error.message);
    } else {
      setIsEditingProfile(false);
      await refreshAllData();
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
      if (error) alert(translateUi("Error al quitar validación: ") + error.message);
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
      if (error) alert(translateUi("Error al validar reto: ") + error.message);
    }

    setTogglingFieldTrick(null);
    await refreshAllData();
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
        alert(translateUi("Error al crear truco: ") + error.message);
      } else {
        setEditingChallenge(null);
        setIsCreatingChallenge(false);
        await refreshAllData();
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
        alert(translateUi("Error al guardar cambios del truco: ") + error.message);
      } else {
        setEditingChallenge(null);
        await refreshAllData();
      }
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
      alert(translateUi("Error al actualizar normatividad: ") + error.message);
    } else {
      setEditingReg(null);
      await refreshAllData();
      alert(translateUi("Normatividad actualizada."));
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
      alert(translateUi("Error al enviar comentario: ") + error.message);
    } else {
      setRegSuggestion('');
      await refreshAllData();
      alert(translateUi("¡Reporte enviado al Admin! Gracias por mantener actualizada la normatividad."));
    }
  };

  const handleDeleteRegFeedback = async (id: string) => {
    await supabase.from('regulation_feedback').delete().eq('id', id);
    await refreshAllData();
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
      await refreshAllData();
    }
  };

  const handleModerateVideo = async (postId: string, action: 'aprobado' | 'eliminar') => {
    if (action === 'eliminar') {
      if (!confirm(translateUi("¿Seguro que deseas eliminar esta publicación de forma permanente?"))) return;
      await supabase.from('cinematic_posts').delete().eq('id', postId);
    } else {
      await supabase.from('cinematic_posts').update({ estado: 'aprobado' }).eq('id', postId);
    }
    await refreshAllData();
  };

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      alert(translateUi("Tu navegador no soporta geolocalización."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setMapCenter([lat, lng]);
      },
      () => {
        alert(translateUi("No se pudo obtener tu ubicación. Revisa los permisos de ubicación en el navegador."));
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
        if (profileAction === 'request') {
          const { error } = await supabase.rpc('nebula_request_pilot_recovery', { p_legacy_id: historicalPilotId.trim() });
          if (error) throw error;
          setHistoricalPilotId('');
          setAuthSuccess(translateUi('Si el perfil cumple los requisitos, la solicitud quedará pendiente de revisión.'));
          return;
        }
        const result = profileAction === 'recover'
          ? await supabase.rpc('redeem_pilot_claim_code', { p_code: claimCode.trim() })
          : await supabase.rpc('claim_or_create_pilot', {
              p_legacy_id: 'NEW', p_nombre_piloto: newPilotName.trim(),
              p_drone_principal: newPilotDrone, p_especialidad: 'Freestyle & Cinematic',
              p_instagram: newPilotInsta,
            });
        if (result.error) throw result.error;
        setClaimCode('');
        if (profileAction === 'new' && newPilotTag.trim()) {
          const { error } = await supabase.from('pilots').update({ tag_piloto: newPilotTag.trim() }).eq('auth_user_id', user.id);
          if (error) alert(authText.tagFailure);
        }
        setShowAuthModal(false);
        await refreshAllData();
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
      const access = await supabase.rpc('nebula_account_access');
      if (access.error?.code === '42501' || access.data === false) {
        await supabase.auth.signOut({ scope: 'local' });
        setAuthError(translateUi('Esta cuenta o sesión no tiene acceso a Nebula Fly.'));
        return;
      }
      if (access.error) throw access.error;
      setShowAuthModal(false);
      await refreshAllData();
    } catch {
      setAuthError(authText.failure);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: newPasswordInput });
    if (error) {
      alert(translateUi("Error al actualizar contraseña: ") + error.message);
    } else {
      setShowUpdatePasswordModal(false);
      setNewPasswordInput('');
      alert(translateUi("¡Contraseña actualizada correctamente!"));
    }
  };

  const handleLogout = async () => {
    clearAdminSession();
    setCurrentUser(null);
    setCurrentPilot(null);
    await supabase.auth.signOut();
    setProfileRequired(false);
    setClaimCode('');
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
      alert(translateUi("Error al enviar reto: ") + error.message);
    } else {
      setSubmitChallenge(null);
      setClipUrl('');
      setClipNotes('');
      await refreshAllData();
      alert(translateUi("¡Clip enviado a revisión! Aparecerá en el Panel Admin."));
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
      alert(translateUi("Error al calificar: ") + error.message);
    } else {
      await refreshAllData();
    }
  };

  const openNewSpotModal = () => {
    setEditingSpotId(null);
    setSpotName('');
    setSpotCountry('');
    setSpotCity('');
    setSpotMunicipio('');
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
    setSpotCountry(spot.pais || '');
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
        alert(translateUi("Error al editar spot: ") + error.message);
      } else {
        setShowSpotModal(false);
        setEditingSpotId(null);
        await refreshAllData();
      }
    } else {
      if (!selectedCoords) {
        alert(translateUi("Haz clic en el mapa para marcar el pin."));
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
        alert(translateUi("Error al crear spot: ") + error.message);
      } else {
        setShowSpotModal(false);
        setSelectedCoords(null);
        await refreshAllData();
      }
    }
  };

  const handleDeleteSpot = async (spotId: string) => {
    if (!confirm(translateUi("¿Seguro que quieres borrar este spot del mapa?"))) return;
    const { error } = await supabase.from('spots').delete().eq('id', spotId);
    if (error) {
      alert(translateUi("Error al eliminar spot: ") + error.message);
    } else {
      if (activeSpot?.id === spotId) setActiveSpot(null);
      await refreshAllData();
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
      alert(translateUi("Error al comentar: ") + error.message);
    } else {
      setNewComment('');
      await refreshAllData();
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
      alert(translateUi("Error al enviar video: ") + error.message);
    } else {
      setShowVideoModal(false);
      setCineTitle('');
      setCineUrl('');
      setCineSpot('');
      await refreshAllData();
      alert(translateUi("¡Video enviado! Aparecerá en la vitrina en cuanto un Admin lo apruebe."));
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

  const availableCountries = Array.from(new Set(spots.map((s) => s.pais || 'Sin país')));
  const filteredSpots = spots.filter((s) => {
    const matchesCountry = spotCountryFilter === 'ALL' || (s.pais || 'Sin país') === spotCountryFilter;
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
        <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 px-3 py-2.5 sm:px-4 md:grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_auto]">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <NextImage
              width={36} height={36} unoptimized loading="eager"
              src={NEBULA_LOGO_URL}
              alt={translateUi("Logotipo de Nebula Fly")}
              className="h-8 w-8 shrink-0 rounded-xl border border-[#00FF88]/40 object-cover shadow-[0_0_16px_rgba(0,255,136,0.25)] sm:h-9 sm:w-9"
            />
            <h1 className="truncate text-sm font-black tracking-wider text-white sm:text-base">
              NEBULA <span className="text-[#00FF88]">FLY</span>
            </h1>
          </div>

          <nav className="col-span-2 row-start-2 hidden min-w-0 md:flex w-fit max-w-full justify-self-center items-center justify-center gap-1 flex-wrap rounded-2xl border border-sky-400/15 bg-[#091124] p-1 xl:col-span-1 xl:col-start-2 xl:row-start-1">
            {([
              { id: 'freestyle', label: dict.nav.freestyle, icon: Flame },
              { id: 'cinematic', label: dict.nav.cinematic, icon: Film },
              { id: 'spots', label: dict.nav.spots, icon: MapPin },
              { id: 'weather', label: dict.nav.weather, icon: CloudSun },
              { id: 'community', label: dict.nav.community, icon: Video },
              { id: 'regulations', label: dict.nav.regulations, icon: Scale },
              { id: 'workshop', label: dict.nav.workshop, icon: Wrench },
              { id: 'tools', label: dict.nav.tools, icon: Zap },
            ] as const).map((nav) => {
              const IconComp = nav.icon;
              const isActive = !adminOpen && mode === nav.id;
              return (
                <button
                  key={nav.id}
                  data-nebula-analytics-module={nav.id}
                  onClick={() => navigateToModule(nav.id)}
                  className={`flex min-h-[30px] shrink-0 items-center gap-1 rounded-full px-1.5 2xl:px-2 py-1 text-[11px] font-extrabold whitespace-nowrap transition ${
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

          <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-self-end gap-1 sm:gap-1.5 xl:col-start-3">
            <LanguageSelector />
            {currentUser && currentPilot ? (
              <div className="flex items-center gap-1 rounded-full border border-[#00FF88]/40 bg-[#091124] p-1 pl-2 shadow-[0_0_15px_rgba(0,255,136,0.12)]">
                <button
                  onClick={() => openPilotDashboard(currentPilot)}
                  title={dict.common.profile}
                  aria-label={dict.common.profile}
                  className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-white transition hover:text-[#00FF88]"
                >
                  {currentPilot.foto_url ? (
                    <NextImage
                      width={24} height={24} unoptimized loading="eager"
                      src={currentPilot.foto_url}
                      alt={currentPilot.nombre_piloto}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 text-[#00FF88]" />
                  )}
                  <span className="hidden max-w-[50px] truncate min-[390px]:block sm:max-w-[85px] 2xl:max-w-[110px]">
                    {currentPilot.tag_piloto || currentPilot.nombre_piloto}
                  </span>
                  <span className="hidden rounded-full bg-[#00FF88]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#00FF88] sm:inline">
                    {currentPilot.xp_total.toLocaleString()} XP
                  </span>
                </button>
                {canUseAdmin && (
                  <button
                    ref={adminButtonRef}
                    type="button"
                    aria-label={adminOpen ? dict.admin.back : dict.admin.open}
                    aria-expanded={adminOpen}
                    aria-controls={adminOpen ? 'nebula-admin-panel' : undefined}
                    onClick={toggleAdmin}
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1 rounded-full border text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00FF88] md:w-auto md:px-2 ${adminOpen ? 'border-amber-400 bg-amber-400 text-black' : 'border-amber-400/40 text-amber-300 hover:bg-amber-400/10'}`}
                  >
                    <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span className="hidden md:inline">{dict.admin.shortLabel}</span>
                    {totalAdminPending > 0 && <span className="hidden xl:inline">({totalAdminPending})</span>}
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  title={authText.signout}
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
                {dict.common.access}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {adminOpen && (
          <section id="nebula-admin-panel" aria-labelledby="nebula-admin-title" className="min-w-0 space-y-5">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-[#091124] p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="nebula-admin-title" ref={adminHeadingRef} tabIndex={-1} className="flex items-center gap-2 text-xl font-black text-white">
                    <ShieldCheck aria-hidden="true" className="h-6 w-6 shrink-0 text-[#00FF88]" />
                    {dict.admin.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">{dict.admin.description}</p>
                </div>
                <button
                  type="button"
                  onClick={toggleAdmin}
                  className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-slate-200 hover:border-[#00FF88]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00FF88]"
                >
                  {dict.admin.back}
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
                {([
                  { id: 'league', title: 'Liga Freestyle', description: 'Validación, trucos y retos', Icon: Trophy },
                  { id: 'cinematic', title: 'Cinemático', description: 'Moderación de videos', Icon: Film },
                  { id: 'pilots', title: 'Pilotos', description: 'Perfiles, roles y recuperación', Icon: Users },
                  { id: 'regulations', title: 'Normatividad', description: 'Regulaciones y sugerencias', Icon: Scale },
                  { id: 'academy', title: 'Academia', description: 'Configuradores y simuladores FPV', Icon: GraduationCap },
                ] as const).map(({ id, title, description, Icon }) => (
                  <button key={id} type="button" aria-pressed={adminSector === id} onClick={() => selectAdminSector(id)} className={`min-w-0 rounded-xl border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00FF88] ${adminSector === id ? 'border-[#00FF88]/60 bg-[#00FF88]/10' : 'border-white/10 bg-[#050914] hover:border-[#00FF88]/30'}`}>
                    <Icon className="mb-2 h-5 w-5 text-[#00FF88]" />
                    <span className="block text-xs font-extrabold text-white sm:text-sm">{translateUi(title)}</span>
                    <span className="mt-1 block text-[10px] text-slate-400 sm:text-xs">{translateUi(description)}</span>
                  </button>
                ))}
              </div>
            </div>
            {adminSector === 'academy' && <AcademyAdmin />}
            {adminSector === 'league' && (
              <div className="space-y-5">
            {/* 0. VALIDADOR RÁPIDO EN CAMPO / SIMULADOR */}
            <div className="space-y-4 rounded-2xl border border-[#00FF88]/35 bg-[#091124] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FF88]/15 px-2.5 py-1 text-xs font-extrabold text-[#00FF88]">
                    <CheckCircle2 className="h-4 w-4" />
                    {translateUi("Validación Rápida (")}{leagueMode === 'irl' ? translateUi("Campo IRL") : translateUi("Simulador SIM")})
                  </span>
                  <p className="mt-1 text-xs text-slate-400">
                    {translateUi("Toca un reto para aprobarlo o quitarlo. El trigger de Supabase sincroniza XP, contador y rango al instante.")}</p>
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
                    placeholder={translateUi("Filtrar truco (ej. Powerloop)...")}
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
                            {busy ? '...' : done ? translateUi("✓ Aprobado") : `+${effXp} XP`}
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
                    {translateUi("Editor & Creador de Catálogo (")}{leagueMode === 'irl' ? translateUi("Campo IRL") : translateUi("Simulador SIM")})
                  </span>
                  <p className="mt-1 text-xs text-slate-400">
                    {translateUi("Toca cualquier truco para editar su nombre, XP, link de tutorial en YouTube o activarlo como Reto Semanal (+25% XP).")}</p>
                </div>
                <button
                  type="button"
                  onClick={openCreateNewChallenge}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00FF88] px-3.5 py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                >
                  <Plus className="h-4 w-4" /> {translateUi("Nuevo Truco (")}{leagueMode.toUpperCase()})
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
                        ? formatUi('Creando Nuevo Truco ({0})', leagueMode.toUpperCase())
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
                      placeholder={translateUi("ID (ej. R061)")}
                    />
                    <input
                      type="text"
                      required
                      value={editingChallenge.truco}
                      onChange={(e) =>
                        setEditingChallenge({ ...editingChallenge, truco: e.target.value })
                      }
                      className="rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white sm:col-span-2"
                      placeholder={translateUi("Nombre del truco")}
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
                      <label className="text-[10px] text-slate-400">{translateUi("XP Base")}</label>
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
                        placeholder={translateUi("XP Base")}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] text-slate-400">
                        {translateUi("Link de YouTube Tutorial / Ejemplo (se genera portada automática)")}</label>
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
                    placeholder={translateUi("Descripción técnica de cómo ejecutar la maniobra...")}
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
                      {translateUi("⭐ Activar como Reto Semanal Destacado (+25% XP automático)")}</label>
                    <button
                      type="submit"
                      disabled={savingChallenge}
                      className="rounded-lg bg-[#00FF88] px-4 py-1.5 text-xs font-extrabold text-[#050914]"
                    >
                      {savingChallenge
                        ? translateUi("Guardando...")
                        : isCreatingChallenge
                        ? translateUi("Crear Truco en Catálogo")
                        : translateUi("Guardar Cambios")}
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
                {translateUi("Retos Ranked Pendientes (")}{pendingSubmissions.length})
              </h3>
              {pendingSubmissions.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#091124] p-6 text-center text-xs text-slate-400">
                  {translateUi("No hay retos pendientes por revisar.")}</div>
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
                            {translateUi("Piloto: ")}{subPilot?.nombre_piloto} (XP: +
                            {subCh ? getEffectiveChallengeXp(subCh) : sub.xp_final})
                          </h3>
                          {(sub.notas_piloto || sub.observaciones) && (
                            <p className="mt-1 text-xs text-slate-400">
                              {translateUi("Nota: “")}{sub.notas_piloto || sub.observaciones}&rdquo;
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
                          placeholder={translateUi("Bonus XP (ej. 200)")}
                          value={adminBonus[sub.id] || ''}
                          onChange={(e) =>
                            setAdminBonus({ ...adminBonus, [sub.id]: Number(e.target.value) })
                          }
                          className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                        />
                        <input
                          type="text"
                          placeholder={translateUi("Feedback del Admin")}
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
                            {translateUi("Aprobar (+XP)")}</button>
                          <button
                            onClick={() => handleAdminDecision(sub, 'rechazado')}
                            className="rounded-lg bg-red-600/80 px-3 py-2 text-xs font-bold text-white hover:bg-red-600"
                          >
                            {translateUi("Rechazar")}</button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
              </div>
            )}
            {adminSector === 'cinematic' && (
              <div className="space-y-5">
            {/* 2. VIDEOS POR APROBAR */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                {translateUi("Videos por Aprobar · Cinemático & Comunidad (")}{pendingVideos.length})
              </h3>
              {pendingVideos.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#091124] p-6 text-center text-xs text-slate-400">
                  {translateUi("No hay videos pendientes de moderación.")}</div>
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
                            {vid.tipo_seccion === 'comunidad' ? translateUi("Comunidad") : translateUi("Cinemático")} ·{' '}
                            {vid.categoria}
                          </span>
                          <h4 className="mt-1 text-sm font-bold text-white">{vid.titulo}</h4>
                          <p className="text-xs text-slate-400">
                            {translateUi("Por ")}{vid.pilots?.nombre_piloto} · {vid.drone_usado}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-white/10 pt-3">
                        <button
                          onClick={() => handleModerateVideo(vid.id, 'aprobado')}
                          className="flex-1 rounded-lg bg-[#00FF88] py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                        >
                          {translateUi("Aprobar y Publicar")}</button>
                        <button
                          onClick={() => handleModerateVideo(vid.id, 'eliminar')}
                          className="rounded-lg bg-red-600/80 px-3 py-2 text-xs font-bold text-white hover:bg-red-600"
                        >
                          {translateUi("Descartar")}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
              </div>
            )}
            {adminSector === 'pilots' && (
              <div className="space-y-5">
            <PilotAccountAdmin pilots={pilots} refreshPilots={refreshAllData} />
            {/* 3. AUDITORÍA DE PILOTOS & GESTIÓN DE ADMINS */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                {translateUi("Auditoría de Pilotos & Equipo Admin (")}{pilots.length})
              </h3>
              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#091124]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.03] text-slate-400">
                      <th className="px-4 py-3">{translateUi("ID / Piloto")}</th>
                      <th className="px-3 py-3">{translateUi("Cuenta")}</th>
                      <th className="px-3 py-3">IRL XP</th>
                      <th className="px-3 py-3">SIM XP</th>
                      <th className="px-3 py-3">Spots</th>
                      <th className="px-3 py-3">{translateUi("Videos")}</th>
                      <th className="px-4 py-3 text-right">{translateUi("Rol Admin")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {pilots.map((p) => {
                      const isAdmin = p.role === 'admin';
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
                                {translateUi("Vinculada")}</span>
                            ) : (
                              <span className="rounded bg-slate-700/50 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                                {translateUi("Sin vincular")}</span>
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
                            {isAdmin ? translateUi('Administrador') : translateUi('Piloto')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
              </div>
            )}
            {adminSector === 'regulations' && (
              <div className="space-y-5">
            {/* 4. EDITAR NORMATIVIDAD + SUGERENCIAS RECIBIDAS */}
            <div className="space-y-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                {translateUi("Editar Normatividad por País & Reportes de Pilotos (")}{regFeedbacks.length})
              </h3>

              <div className="flex flex-wrap gap-2">
                {regulations.map((reg) => (
                  <button
                    key={reg.id}
                    onClick={() => setEditingReg(reg)}
                    className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-[#00FF88]"
                  >
                    <NextImage
                      width={40} height={27} unoptimized loading="eager"
                      src={`https://flagcdn.com/w40/${reg.country_code.toLowerCase()}.png`}
                      alt={reg.country}
                      className="h-4 w-6 rounded-xs object-cover"
                    />
                    {translateUi("Editar ")}{reg.country}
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
                      {translateUi("Editando Normatividad · ")}{editingReg.country}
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
                    placeholder={translateUi("Autoridad y Norma")}
                  />
                  <textarea
                    rows={2}
                    value={editingReg.summary}
                    onChange={(e) => setEditingReg({ ...editingReg, summary: e.target.value })}
                    className="w-full rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                    placeholder={translateUi("Resumen de reglas")}
                  />
                  <input
                    type="text"
                    value={editingReg.tips}
                    onChange={(e) => setEditingReg({ ...editingReg, tips: e.target.value })}
                    className="w-full rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                    placeholder={translateUi("Recomendación práctica")}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="url"
                      value={editingReg.rules_url}
                      onChange={(e) =>
                        setEditingReg({ ...editingReg, rules_url: e.target.value })
                      }
                      className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                      placeholder={translateUi("URL Reglamento Oficial")}
                    />
                    <input
                      type="url"
                      value={editingReg.map_url}
                      onChange={(e) => setEditingReg({ ...editingReg, map_url: e.target.value })}
                      className="rounded-lg border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                      placeholder={translateUi("URL Mapa Zonas Restringidas")}
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#00FF88] px-4 py-2 text-xs font-extrabold text-[#050914]"
                  >
                    {translateUi("Guardar Cambios de Normatividad")}</button>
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
                          {fb.pais} · {fb.pilots?.nombre_piloto || translateUi('Piloto')}
                        </span>
                        <p className="mt-1 text-xs text-slate-200">{fb.mensaje}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteRegFeedback(fb.id)}
                        className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/20"
                      >
                        {translateUi("Marcar Revisado")}</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
              </div>
            )}
          </section>
        )}
        <div hidden={adminOpen}>
        {loading && mode !== 'regulations' ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#00FF88] border-t-transparent" />
            <p className="text-sm">{dict.common.syncing}</p>
          </div>
        ) : mode === 'freestyle' ? (
          <div className="animate-hud-enter">
            {/* HERO STATS */}
            <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:border-sky-400/35">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Users className="h-4 w-4 text-sky-400" />
                  {dict.views.activePilots}
                </div>
                <p className="mt-1 text-2xl font-black text-white">{pilots.length}</p>
              </div>
              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:border-sky-400/35">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Flame className="h-4 w-4 text-[#00FF88]" />
                  {lang === 'en' ? (leagueMode === 'irl' ? 'Real-flight catalog (IRL)' : 'Simulator catalog') : `${dict.views.catalog} ${leagueMode === 'irl' ? dict.views.field : dict.views.simulator}`}
                </div>
                <p className="mt-1 text-2xl font-black text-white">{modeChallenges.length}</p>
              </div>
              <div
                onClick={() => setMode('spots')}
                className="cursor-pointer rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4 transition hover:-translate-y-0.5 hover:border-[#00FF88]/50"
              >
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  {dict.views.mapSpots}
                </div>
                <p className="mt-1 text-2xl font-black text-white">{spots.length}</p>
              </div>
              <div
                onClick={() => leaderXp > 0 && leaderPilot && openPilotDashboard(leaderPilot)}
                className="cursor-pointer rounded-2xl border border-[#00FF88]/40 bg-gradient-to-br from-[#00FF88]/15 via-[#091124] to-[#050914] p-4 shadow-[0_0_20px_rgba(0,255,136,0.12)] transition hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#00FF88]">
                  <Crown className="h-4 w-4" />
                  {dict.views.leader} #1 ({leagueMode === 'irl' ? 'IRL' : 'SIM'})
                </div>
                <p className="mt-1 truncate text-xl font-black text-white">
                  {leaderXp > 0
                    ? leaderPilot?.tag_piloto || leaderPilot?.nombre_piloto
                    : dict.views.noLeader}
                </p>
              </div>
            </section>

            {/* SELECTOR GLOBAL DE LIGA: CAMPO REAL (IRL) VS SIMULADOR FPV */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/20 bg-[#091124] p-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-300">
                <span>{dict.views.leagueMode}</span>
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
                  {dict.views.irl}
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
                  {dict.views.sim}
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
                  {dict.views.ranking} ({pilots.length})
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
                  {dict.views.tricks} ({modeChallenges.length})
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
                  {dict.views.ranks}
                </button>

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
                      placeholder={dict.views.search}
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
                        {r === 'ALL' ? dict.views.all : r}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredPilots.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-xs text-slate-400">
                    {dict.views.noPilots}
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
                              #1 {dict.views.leader} {leagueMode === 'irl' ? dict.views.fieldLeader : dict.views.simulator}
                            </div>
                          )}

                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                              <div className="relative">
                                {pilot.foto_url ? (
                                  <NextImage
                                    width={48} height={48} unoptimized loading="eager"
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
                                {realApprovedCount} / 60 {dict.views.challenges}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4">
                            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                              <span>{dict.views.fullProfile}</span>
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
                          {tier === 'ALL' ? `${lang === 'en' ? 'All' : 'Todos'} (${modeChallenges.length})` : tier}
                        </button>
                      )
                    )}
                  </div>

                  {currentPilot && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#00FF88]/40 bg-[#00FF88]/10 px-3.5 py-1.5 text-xs font-extrabold text-[#00FF88]">
                      <CheckCircle2 className="h-4 w-4" />
                      {lang === 'en' ? 'Your progress' : 'Tu progreso'} {leagueMode.toUpperCase()}: {myCompletedInCurrentMode} /{' '}
                      {modeChallenges.length} {lang === 'en' ? 'mastered' : 'dominados'}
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
                              <NextImage
                                width={480} height={360} unoptimized loading="eager"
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
                                  {lang === 'en' ? 'Mastered ·' : 'Dominado ·'} {ch.id}
                                </span>
                              ) : (
                                <span className="absolute left-2.5 top-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-300 backdrop-blur-sm">
                                  {ch.id}
                                </span>
                              )}

                              {ch.featured && (
                                <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-black shadow-md">
                                  <Star className="h-3 w-3 fill-current" /> {lang === 'en' ? 'Weekly challenge +25% XP' : 'Reto Semanal +25% XP'}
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
                              {lang === 'en' ? 'Completed' : 'Completado'}
                            </span>
                          ) : userSub?.estado === 'pendiente' ? (
                            <span className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-bold text-amber-300">
                              <Clock className="h-3.5 w-3.5" />
                              {lang === 'en' ? 'Under review' : 'En Revisión'}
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
                              {lang === 'en' ? 'Upload clip' : 'Subir Clip'}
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
                    {lang === 'en' ? 'Nebula Fly competitive progression' : 'Progresión Competitiva Nebula Fly'}
                  </div>
                  <h2 className="mt-1 text-2xl font-black text-white">{lang === 'en' ? 'Rank system' : 'Sistema de Rangos'}</h2>
                  <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                    {lang === 'en' ? 'View your current rank in real flight (IRL) and FPV simulation (SIM), from Bronze to Onyx.' : 'Visualiza tu rango actual tanto en Campo Real (IRL) como en Simulador FPV (SIM) escalando desde Bronze hasta Onyx.'}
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
                                  {lang === 'en' ? '🔥 YOUR IRL RANK' : '🔥 TU RANGO IRL'}
                                </span>
                              )}
                              {isMySimRank && (
                                <span className="rounded-full bg-cyan-400 px-2.5 py-0.5 text-[10px] font-black text-[#050914]">
                                  {lang === 'en' ? '🎮 YOUR SIM RANK' : '🎮 TU RANGO SIM'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="font-mono text-sm font-black text-white sm:w-48">
                          {rank.rangeText}
                        </div>

                        <p className="text-xs leading-relaxed text-slate-300 sm:max-w-md">
                          {lang === 'en' ? (['Reserved for exceptional pilots. Absolute flow, surgical precision and total control.', 'Elite pilots with extremely clean execution and advanced mastery.', 'Advanced precision, speed and technical control.', 'Greater drone mastery, solid execution and aggressive flow.', 'Pilots begin linking lines with greater control and consistency.', 'First flights. Basic control and adaptation to freestyle.'][idx] ?? rank.desc) : rank.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        ) : mode === 'spots' ? (
          /* MÓDULO MAPA DE SPOTS */
          <div className="animate-hud-enter space-y-6">
            <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-3 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-white">{translateUi("Mapa Táctico de Spots FPV")}</h2>
                  <p className="text-xs text-slate-400">
                    {translateUi("Capas Callejero, Topográfico e Híbrido, perfil topográfico punto por punto, información de acceso/RF y navegación directa.")}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleLocateUser}
                    className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/40 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-900/50"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    {translateUi("Mi Ubicación GPS")}</button>
                  <button
                    onClick={() => {
                      if (!currentPilot) {
                        setShowAuthModal(true);
                      } else if (!selectedCoords) {
                        alert(
                          translateUi("Primero haz clic en el mapa con la herramienta \"Marcar Spot\" para colocar el pin.")
                        );
                      } else {
                        openNewSpotModal();
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-[#00FF88] px-4 py-2 text-xs font-extrabold text-[#050914] hover:bg-[#33ff9f]"
                  >
                    <Plus className="h-4 w-4" />
                    {selectedCoords ? translateUi("Registrar Spot en este Pin") : translateUi("Agregar Spot")}
                  </button>
                </div>
              </div>

              {selectedCoords && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00FF88]/40 bg-[#00FF88]/10 px-4 py-2.5 text-xs text-emerald-100">
                  <span>
                    {translateUi("📍 Pin marcado en: ")}<strong>{selectedCoords.lat}, {selectedCoords.lng}</strong>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => { setSelectedCoords(null); setPinReset(n => n + 1); }} className="rounded-lg border border-red-400/40 px-3 py-1 font-bold text-red-300">{translateUi("Limpiar pin")}</button>
                    <button
                      onClick={() => {
                        setWeatherTargetCoords(selectedCoords);
                        setWeatherTargetLabel(`Pin (${selectedCoords.lat}, ${selectedCoords.lng})`);
                        setMode('weather');
                      }}
                      className="rounded-lg bg-amber-400 px-3 py-1 font-bold text-black hover:bg-amber-300"
                    >
                      {translateUi("☀️ Ver Clima aquí")}</button>
                    <button
                      onClick={() => {
                        if (!currentPilot) setShowAuthModal(true);
                        else openNewSpotModal();
                      }}
                      className="rounded-lg bg-[#00FF88] px-3 py-1 font-extrabold text-[#050914]"
                    >
                      {translateUi("Completar datos del Spot →")}</button>
                  </div>
                </div>
              )}

              <SpotMap
                spots={filteredSpots}
                selectedCoords={selectedCoords}
                pinReset={pinReset}
                onSelectCoords={(lat, lng) => setSelectedCoords({ lat, lng })}
                onSelectSpot={(spot) => setActiveSpot(spot)}
                center={mapCenter}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <Globe className="h-4 w-4 text-[#00FF88]" />
                {translateUi("Filtrar Spots:")}</div>
              <select
                value={spotCountryFilter}
                onChange={(e) => setSpotCountryFilter(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#050914] px-3 py-1.5 text-xs text-white"
              >
                <option value="ALL">{translateUi("Todos los países (")}{spots.length})</option>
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
                  placeholder={translateUi("Buscar por nombre, estado o municipio...")}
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
                  {translateUi("Mis Favoritos (")}{favoriteSpotIds.length})
                </button>
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-400">
                  {translateUi("Spots Encontrados (")}{filteredSpots.length})
                </h3>
                {filteredSpots.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                    {translateUi("No hay spots con ese filtro todavía. Haz clic en el mapa para registrar uno.")}</div>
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
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-white">{spot.nombre}</h4>
                            <p className="mt-0.5 text-xs text-[#00FF88]">
                              {spot.pais || translateUi("Sin país")} · {spot.ciudad}
                              {spot.municipio ? ` · ${spot.municipio}` : ''} · {spot.tipo_vuelo}
                            </p>
                          </div>
                          <div
                            className="flex shrink-0 flex-nowrap items-center gap-1.5"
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
                                  {translateUi("☀️ Clima")}</button>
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
                            {translateUi("🚪 Acceso: ")}<strong>{spot.acceso || translateUi("Libre / Público")}</strong>
                          </span>
                          <span className="rounded bg-white/5 px-2 py-0.5 text-cyan-300">
                            📡 RF: <strong>{spot.interferencia_rf || translateUi("Limpia (Baja)")}</strong>
                          </span>
                          <span className="rounded bg-white/5 px-2 py-0.5 text-emerald-300">
                            {translateUi("🕒 Horario: ")}<strong>{spot.mejor_horario || translateUi("Cualquier hora")}</strong>
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-300">{spot.descripcion}</p>

                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                          <span>
                            {translateUi("Riesgo: ")}<strong className="text-amber-300">{spot.nivel_riesgo}</strong> ·{' '}
                            {spot.updated_by_name
                              ? `Editado por ${spot.updated_by_name}`
                              : translateUi("Spot verificado")}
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
                                <Edit3 className="h-3 w-3" /> {translateUi("Editar")}</button>
                              <button
                                onClick={() => handleDeleteSpot(spot.id)}
                                className="inline-flex items-center gap-1 rounded bg-red-950/60 px-2 py-1 text-red-300 hover:bg-red-900/60"
                              >
                                <Trash2 className="h-3 w-3" /> {translateUi("Borrar")}</button>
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
                      : translateUi("Selecciona un spot para comentar")}
                  </h3>
                </div>

                {activeSpot ? (
                  <div className="mt-4 space-y-4">
                    <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                      {spotComments.filter((c) => c.spot_id === activeSpot.id).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          {translateUi("Nadie ha comentado este spot aún. Comparte tips de frecuencia VTX, acceso o seguridad.")}</p>
                      ) : (
                        spotComments
                          .filter((c) => c.spot_id === activeSpot.id)
                          .map((c) => (
                            <div key={c.id} className="rounded-xl bg-[#050914] p-3">
                              <p className="text-xs font-bold text-[#00FF88]">
                                {c.pilots?.nombre_piloto || translateUi('Piloto')}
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
                            ? translateUi("Escribe un consejo o reporte del spot...")
                            : translateUi("Inicia sesión para comentar")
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
                    {translateUi("Haz clic en un dron del mapa o en una tarjeta de spot para ver sus reportes y dejar comentarios.")}</p>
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
             key={currentPilot?.id ?? "guest"}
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
        ) : mode === 'workshop' ? (
          <section className="animate-hud-enter space-y-6">
            <WorkshopHub active={academyTab} onChange={setAcademyTab} lang={lang} />
            {academyTab === 'learning' || academyTab === 'components' ? <WorkshopKnowledge tab={academyTab} /> : academyTab === 'calculators' ? <EngineeringLab /> : academyStatus !== 'ready' ? (
              <div role="status" className="rounded-2xl border border-[#00FF88]/25 bg-[#091124] p-6 text-slate-300">
                {academyStatus === 'loading' ? dict.common.loadingResources : dict.common.resourceError}
                {academyStatus === 'error' && <button className="ml-3 text-[#00FF88]" onClick={refreshAcademy}>{dict.common.retry}</button>}
              </div>
            ) : (academyTab === 'simulators' ? academySimulators.length === 0 : academyGroups.length === 0) ? (
              <p className="rounded-2xl border border-white/10 bg-[#091124] p-6 text-slate-300">{translateUi("No hay recursos publicados.")}</p>
            ) : academyTab === 'simulators' ? (
          <section className="animate-hud-enter space-y-6">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                <Gamepad2 className="h-4 w-4" />
                {dict.simulators.badge}
              </div>
              <h2 className="mt-2 text-2xl font-black text-white">
                {dict.simulators.title}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
  {dict.simulators.subtitle}
</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {academySimulators.map((sim) => {
                return (
                  <div
                    key={sim.id}
                    className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#091124] transition duration-300 hover:-translate-y-1 hover:shadow-xl ${sim.accent}`}
                  >
                    <div>
                      <div className="relative h-40 w-full overflow-hidden bg-[#050914]">
                        <SimulatorCoverImage key={sim.covers.join("|")} covers={sim.covers} name={sim.name} />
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
                      {dict.simulators.cta} →
                    </a>
                  </div>
                );
              })}
            </div>
          </section>
            ) : (
          <section className="animate-hud-enter space-y-8">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                <Wrench className="h-4 w-4" />
                {translateUi("Centro Técnico & Herramientas de Banco")}</div>
              <h2 className="mt-2 text-2xl font-black text-white">
                {translateUi("Taller FPV · Configuradores & Firmware Oficial")}</h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                {translateUi("Accesos directos verificados a las plataformas web de Betaflight, AM32, ExpressLRS, EdgeTX, ESCs y sistemas de video digital HD para configurar tus drones desde el navegador.")}</p>
            </div>

            {academyGroups.map((group) => (
              <div key={group.category} className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {group.category}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {group.items.map((tool) => (
                    <a
                      key={tool.id}
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#091124] transition duration-300 hover:-translate-y-1 hover:shadow-xl ${tool.accent}`}
                    >
                      <div>
                        <div
                          className={`relative flex h-28 w-full flex-col justify-between overflow-hidden bg-gradient-to-br p-4 ${tool.gradient}`}
                        >
                          <div className="flex items-center justify-between relative z-10">
                            <span className="rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                              {tool.badge}
                            </span>
                            <ExternalLink className="h-4 w-4 text-white/75 transition group-hover:scale-110" />
                          </div>

                          {tool.covers.length > 0 && <div className="absolute inset-0"><SimulatorCoverImage key={tool.covers.join("|")} covers={tool.covers} name={tool.name} /><div className="absolute inset-0 bg-black/40" /></div>}
                          {tool.showTechnical && <div className="relative flex items-center gap-2.5">
                            {tool.iconType !== 'none' && <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#050914]/80">
                              {tool.iconType === 'radio' ? <Radio className="h-5 w-5" /> : tool.iconType === 'vtx' ? <Eye className="h-5 w-5" /> : tool.iconType === 'gps' ? <Navigation className="h-5 w-5" /> : tool.iconType === 'esc' ? <Zap className="h-5 w-5" /> : tool.iconType === 'tool' ? <Wrench className="h-5 w-5" /> : tool.iconType === 'sim' ? <Gamepad2 className="h-5 w-5" /> : <Cpu className="h-5 w-5" />}
                            </div>}
                            <span className="min-w-0 break-words font-mono text-sm font-black tracking-wider text-white">{tool.shortCode}</span>
                          </div>}
                        </div>

                        <div className="p-4">
                          <h4 className="text-base font-black text-white">{tool.name}</h4>
                          <p className="mt-0.5 text-[11px] font-bold opacity-90">{tool.tag}</p>
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{tool.desc}</p>
                        </div>
                      </div>

                      <div className="border-t border-white/10 px-4 py-3 text-xs font-extrabold text-white group-hover:text-[#00FF88]">
                        {translateUi("Abrir Herramienta →")}</div>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </section>
            )}
          </section>
        ) : mode === 'regulations' ? (
          /* MÓDULO NORMATIVIDAD */
          <section className="animate-hud-enter space-y-6">
            <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00FF88]">
                <Scale className="h-4 w-4" />
                {lang === 'en' ? "Air Safety & International Legal Framework" : "Seguridad Aérea & Marco Legal Internacional"}
              </div>
              <h2 className="mt-2 text-2xl font-black text-white">
                {lang === 'en' ? "Official Drone Regulations by Country" : "Normatividad Oficial de Drones por País"}
              </h2>
              {regulationsStatus === 'loading' ? (
                <p role="status" className="mt-4 text-sm text-slate-300">{dict.regulations.loading}</p>
              ) : regulationsStatus === 'error' ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <p role="alert" className="text-sm text-amber-200">{dict.regulations.error}</p>
                  <button type="button" onClick={reloadRegulations} className="rounded-lg border border-white/20 px-3 py-2 text-xs font-bold text-white hover:border-[#00FF88]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00FF88]">
                    {dict.common.retry}
                  </button>
                </div>
              ) : regulations.length === 0 ? (
                <p role="status" className="mt-4 max-w-2xl text-sm text-slate-300">{dict.regulations.empty}</p>
              ) : (
                <>
                  <p className="mt-1 max-w-2xl text-sm text-slate-300">{dict.regulations.selectCountry}</p>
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
                            <NextImage
                              width={80} height={52} unoptimized loading="eager"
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
                </>
              )}
            </div>

            {regulationsStatus === 'ready' && activeRegulation && (
              <div className="rounded-2xl border border-sky-400/15 bg-[#091124]/90 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-4">
                    <NextImage
                      width={80} height={55} unoptimized loading="eager"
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
                  💡 <strong>{lang === 'en' ? "Pilot recommendation:" : "Recomendación para pilotos:"}</strong> {activeRegulation.tips}
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <a
                    href={activeRegulation.rules_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-white/15 bg-[#050914] p-4 text-xs font-bold text-white transition hover:border-[#00FF88]/50"
                  >
                    <span>{lang === 'en' ? 'View official regulations' : 'Consultar Reglamento Oficial'} ({activeRegulation.country})</span>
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
                    {lang === 'en' ? `Has a law or link changed in ${activeRegulation.country}? Send a note to the admin` : `¿Cambió alguna ley o enlace en ${activeRegulation.country}? Envía una nota al Admin`}
                  </h4>
                  <form onSubmit={handleSendRegSuggestion} className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      placeholder={
                        currentPilot
                          ? (lang === 'en' ? `Suggest a regulatory update for ${activeRegulation.country}...` : `Sugerir actualización normativa para ${activeRegulation.country}...`)
                          : (lang === 'en' ? 'Sign in to send suggestions to the admin' : 'Inicia sesión para enviar sugerencias al Admin')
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
                      {lang === 'en' ? "Send to Admin" : "Enviar al Admin"}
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
                  {mode === 'cinematic' ? dict.views.cinematicBadge : dict.views.communityBadge}
                </div>
                <h2 className="mt-2 text-2xl font-black text-white">
                  {mode === 'cinematic'
                    ? dict.views.cinematicTitle
                    : dict.views.communityTitle}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-slate-300">
                  {mode === 'cinematic'
                    ? dict.views.cinematicDesc
                    : dict.views.communityDesc}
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
                    {dict.views.popular}
                  </button>
                  <button
                    onClick={() => setVideoSort('recent')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      videoSort === 'recent'
                        ? 'bg-[#00FF88] text-[#050914]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {dict.views.recent}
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
                  {mode === 'cinematic' ? dict.views.submitShowcase : dict.views.submitCommunity}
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
                      {dict.views.officialServer}
                    </span>
                    <h3 className="mt-2 text-lg font-black text-white">Discord Nebula Fly</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {dict.views.discordDesc}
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
                      {dict.views.directChat}
                    </span>
                    <h3 className="mt-2 text-lg font-black text-white">{dict.views.telegram}</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {dict.views.telegramDesc}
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
                      {dict.views.instagramDesc}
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
                  {dict.views.noVideos}
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
                  {dict.views.videoHelp}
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
                              {translateUi("Por ")}<span className="text-slate-200">{post.pilots?.nombre_piloto}</span>{' '}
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
        </div>
      </main>

      {/* BARRA TÁCTIL INFERIOR EN MÓVIL (4 ACCESOS + MENÚ "MÁS") */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#050914]/95 backdrop-blur-xl px-2 py-2">
        <div className="grid grid-cols-5 items-center gap-1">
          {([
            { id: 'freestyle', label: dict.nav.mobileLeague, icon: Flame },
            { id: 'spots', label: dict.nav.spots, icon: MapPin },
            { id: 'weather', label: dict.nav.weather, icon: CloudSun },
            { id: 'tools', label: dict.nav.mobileField, icon: Zap },
          ] as const).map((item) => {
            const IconC = item.icon;
            const active = !adminOpen && mode === item.id && !mobileMoreOpen;
            return (
              <button
                key={item.id}
                data-nebula-analytics-module={item.id}
                onClick={() => navigateToModule(item.id)}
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
              (!adminOpen && ['cinematic', 'community', 'regulations', 'workshop'].includes(mode))
                ? 'text-[#00FF88] bg-[#00FF88]/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="text-sm leading-none h-4 flex items-center">☰</span>
            <span>{dict.nav.mobileMore}</span>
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
                {dict.moreMenu.title}
              </span>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-white/5"
              >
                {dict.moreMenu.close} ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {([
                { id: 'cinematic', label: dict.nav.cinematic, desc: dict.moreMenu.cinematicDesc, icon: Film },
                { id: 'community', label: dict.nav.community, desc: dict.moreMenu.communityDesc, icon: Video },
                { id: 'regulations', label: dict.nav.regulations, desc: dict.moreMenu.regulationsDesc, icon: Scale },
                { id: 'workshop', label: dict.nav.workshop, desc: dict.moreMenu.workshopDesc, icon: Wrench },
              ] as const).map((item) => {
                const IconC = item.icon;
                const active = !adminOpen && mode === item.id;
                return (
                  <button
                    key={item.id}
                    data-nebula-analytics-module={item.id}
                    onClick={() => navigateToModule(item.id)}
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
                  <NextImage
                    width={64} height={64} unoptimized loading="eager"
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
                          <Crown className="h-3 w-3" /> {translateUi("#1 LÍDER IRL")}</span>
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
                      topTricks,
                      translateUi
                    );
                  }}
                  className="flex items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-950/40 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-900/50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {translateUi("Historia 9:16 Pro")}
                </button>

                {currentPilot?.id === inspectedPilot.id && (
                  <button
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className="flex items-center gap-1 rounded-xl border border-[#00FF88]/40 bg-[#00FF88]/15 px-3 py-1.5 text-xs font-bold text-[#00FF88] hover:bg-[#00FF88] hover:text-[#050914]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {isEditingProfile ? translateUi("Cancelar") : translateUi("Editar Perfil")}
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
                      <Link2 className="h-3.5 w-3.5" /> {translateUi("Portafolio / Web")}</a>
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
                  {translateUi("Personalizar Perfil, Tag & Redes Sociales")}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] text-slate-400">{translateUi("Nombre del Piloto")}</label>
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
                      {translateUi("Tag / Callsign de Piloto (opcional)")}</label>
                    <input
                      type="text"
                      placeholder={translateUi("Ej. AGNNI_FPV")}
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">{translateUi("Estilos de Vuelo")}</label>
                    <input
                      type="text"
                      value={editStyles}
                      onChange={(e) => setEditStyles(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">{translateUi("Flota de Drones")}</label>
                    <input
                      type="text"
                      value={editDrones}
                      onChange={(e) => setEditDrones(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">{translateUi("Gear (Radio / Gafas / Cámara)")}</label>
                    <input
                      type="text"
                      placeholder={translateUi("Ej. Boxer ELRS · Goggles 3 · O4 Pro")}
                      value={editGear}
                      onChange={(e) => setEditGear(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">{translateUi("Bio corta / Lema")}</label>
                    <input
                      type="text"
                      placeholder={translateUi("Piloto freestyle y cinemático...")}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#091124] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-400">
                      {translateUi("Link Directo de Foto (Cloudinary, Imgur, Discord...)")}</label>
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
                    <label className="text-[11px] text-slate-400">{translateUi("Página Web / Portafolio URL")}</label>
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
                  {savingProfile ? translateUi("Guardando...") : translateUi("Guardar Cambios del Perfil")}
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
                          {translateUi("🔥 Campo Real (IRL)")}</span>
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
                        {irlDoneCount} {translateUi("/ 60 retos · ❤️ ")}{totalLikesReceived} {translateUi("votos")}</p>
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
                          {translateUi("🎮 Simulador FPV (SIM)")}</span>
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
                      <p className="mt-0.5 text-xs text-slate-400">{simDoneCount} {translateUi("/ 60 retos")}</p>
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
                        {translateUi("Retos ")}{profileLeagueView.toUpperCase()}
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
                      <p className="text-[11px] text-slate-400">{translateUi("Spots Subidos")}</p>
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
                      <p className="text-[11px] text-slate-400">{translateUi("Videos Compartidos")}</p>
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
                            {translateUi("🔒 Pendientes (")}{profileLeagueView.toUpperCase()})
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
                          <p className="text-[11px] text-slate-400">{translateUi("🔒 Enviados a Evaluar")}</p>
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
                          <p className="text-[11px] text-slate-400">{translateUi("🔒 Spots Favoritos")}</p>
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
                            {translateUi("Ejercicios Completados ")}{profileLeagueView.toUpperCase()} (
                            {completedChallengesList.length})
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            {translateUi("Toca uno para verlo en el Catálogo →")}</span>
                        </div>
                        {completedChallengesList.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            {translateUi("Aún no tienes ejercicios completados en esta modalidad.")}</p>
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
                                    <NextImage
                                      width={64} height={40} unoptimized loading="eager"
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
                            {translateUi("Ejercicios Pendientes ")}{profileLeagueView.toUpperCase()} (
                            {pendingCatalogList.length})
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            {translateUi("Toca uno para practicarlo / entregarlo →")}</span>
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
                                  <NextImage
                                    width={64} height={40} unoptimized loading="eager"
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
                          {translateUi("Entregas en Revisión por Admin (")}{pendingSubs.length})
                        </h4>
                        {pendingSubs.length === 0 ? (
                          <p className="text-xs text-slate-400">{translateUi("No tienes clips pendientes de revisión.")}</p>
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
                                  <span className="text-amber-300">{translateUi("En revisión")}</span>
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
                          {translateUi("Spots Subidos por ")}{inspectedPilot.nombre_piloto} ({pilotSpotsList.length})
                        </h4>
                        {pilotSpotsList.length === 0 ? (
                          <p className="text-xs text-slate-400">{translateUi("Aún no ha registrado spots en el mapa.")}</p>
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
                          {translateUi("Mis Spots Favoritos / Por Visitar (")}{pilotFavSpotsList.length})
                        </h4>
                        {pilotFavSpotsList.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            {translateUi("Marca spots con el ícono de marcador en la pestaña Spots para guardarlos aquí.")}</p>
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
                          {translateUi("Videos Compartidos (")}{pilotVideosList.length})
                        </h4>
                        {pilotVideosList.length === 0 ? (
                          <p className="text-xs text-slate-400">{translateUi("Aún no ha compartido videos.")}</p>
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

      {showAuthModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="animate-hud-enter w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#00FF88]/30 bg-[#091124] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-white">{profileRequired ? authText.complete : authText.title}</h3>
              <LanguageSelector />
              <button aria-label={authText.dismiss} disabled={authLoading} onClick={() => { setShowAuthModal(false); setClaimCode(''); }} className="text-slate-400"><X className="h-5 w-5" /></button>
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
                <select aria-label={authText.complete} disabled={authLoading} value={profileAction} onChange={e => { setProfileAction(e.target.value as typeof profileAction); setClaimCode(''); setHistoricalPilotId(''); setAuthError(''); setAuthSuccess(''); }} className="w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white"><option value="new">{authText.new}</option><option value="request">{translateUi('Solicitar recuperación de perfil')}</option><option value="recover">{authText.recover}</option></select>
                {profileAction === 'request' ? (
                  <label className="block text-xs text-slate-400">{translateUi('Identificador histórico del piloto')}
                    <input type="text" required maxLength={80} autoComplete="off" value={historicalPilotId} onChange={e => setHistoricalPilotId(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white" />
                  </label>
                ) : profileAction === 'recover' ? <input type="text" required minLength={64} maxLength={64} pattern="[0-9a-fA-F]{64}" autoComplete="off" spellCheck={false} placeholder={authText.code} value={claimCode} onChange={e => setClaimCode(e.target.value.trim())} className="w-full rounded-xl border border-white/15 bg-[#050914] p-2 text-white" /> : (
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
              <h3 className="text-base font-extrabold text-white">{translateUi("Nueva Contraseña")}</h3>
            </div>
            <form onSubmit={handleConfirmNewPassword} className="mt-4 space-y-3">
              <input
                type="password"
                required
                minLength={6}
                placeholder={translateUi("Escribe tu nueva contraseña (mín. 6 caracteres)")}
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#00FF88] py-2 text-xs font-extrabold text-[#050914]"
              >
                {translateUi("Guardar Nueva Contraseña")}</button>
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
                  {translateUi("Link del Clip (YouTube, Instagram Reel o Google Drive)")}</label>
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
                <label className="text-xs text-slate-300">{translateUi("Notas para el Admin (opcional)")}</label>
                <input
                  type="text"
                  value={clipNotes}
                  onChange={(e) => setClipNotes(e.target.value)}
                  placeholder={translateUi("Ej. Grabado en 5” con GoPro Hero 11")}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] hover:bg-[#33ff9f]"
              >
                {submitting ? translateUi("Enviando...") : translateUi("Enviar Clip a Evaluación")}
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
                {editingSpotId ? translateUi("Editar Spot FPV") : translateUi("Registrar Nuevo Spot FPV")}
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
                {translateUi("📍 Coordenadas: ")}{selectedCoords.lat}, {selectedCoords.lng} {translateUi("(haz clic en el mapa si deseas mover el pin)")}</p>
            )}

            <form onSubmit={handleSaveSpot} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder={translateUi("Nombre del Spot (ej. Ex-Hacienda / Parque La Marquesa)")}
                value={spotName}
                onChange={(e) => setSpotName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder={translateUi("País (ej. México)")}
                  value={spotCountry}
                  onChange={(e) => setSpotCountry(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder={translateUi("Estado / Región")}
                  value={spotCity}
                  onChange={(e) => setSpotCity(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder={translateUi("Municipio / Alcaldía")}
                  value={spotMunicipio}
                  onChange={(e) => setSpotMunicipio(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">{translateUi("Modalidad de Vuelo")}</label>
                  <select
                    value={spotType}
                    onChange={(e) => setSpotType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                  >
                    <option value="Freestyle / Bando">{translateUi("Freestyle / Edificio abandonado")}</option>
                    <option value="Cinemático / Montaña">{translateUi("Cinemático / Montaña")}</option>
                    <option value="Parque / Práctica">{translateUi("Parque / Práctica")}</option>
                    <option value="Tiny Whoop / Indoor">{translateUi("Tiny Whoop / Interiores")}</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">{translateUi("Nivel de Riesgo")}</label>
                  <select
                    value={spotRisk}
                    onChange={(e) => setSpotRisk(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                  >
                    <option value="Bajo">{translateUi("Riesgo Bajo")}</option>
                    <option value="Medio">{translateUi("Riesgo Medio")}</option>
                    <option value="Alto">{translateUi("Riesgo Alto")}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">{translateUi("Tipo de Acceso")}</label>
                  <select
                    value={spotAccess}
                    onChange={(e) => setSpotAccess(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Libre / Público">{translateUi("Libre / Público")}</option>
                    <option value="Con Permiso">{translateUi("Con Permiso")}</option>
                    <option value="Discreto / Bando">{translateUi("Discreto / Bando")}</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">{translateUi("Interferencia RF")}</label>
                  <select
                    value={spotRf}
                    onChange={(e) => setSpotRf(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Limpia (Baja)">{translateUi("Limpia (Baja)")}</option>
                    <option value="Moderada">{translateUi("Moderada")}</option>
                    <option value="Alta (WiFi/Antenas)">{translateUi("Alta (Antenas)")}</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">{translateUi("Mejor Horario")}</label>
                  <select
                    value={spotSchedule}
                    onChange={(e) => setSpotSchedule(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050914] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Cualquier hora">{translateUi("Cualquier hora")}</option>
                    <option value="Mañana (7am-11am)">{translateUi("Mañana (7-11am)")}</option>
                    <option value="Atardecer / Golden Hour">{translateUi("Hora dorada")}</option>
                    <option value="Fines de semana">{translateUi("Fines de semana")}</option>
                  </select>
                </div>
              </div>

              <textarea
                required
                rows={3}
                placeholder={translateUi("Describe el spot, obstáculos, seguridad, dónde estacionar y tips de VTX...")}
                value={spotDesc}
                onChange={(e) => setSpotDesc(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] hover:bg-[#33ff9f]"
              >
                {editingSpotId ? translateUi("Guardar Cambios del Spot") : translateUi("Publicar Spot en el Mapa")}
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
                  ? translateUi("Enviar Video a Vitrina Cinemática")
                  : translateUi("Compartir Video en Comunidad")}
              </h3>
              <button
                onClick={() => setShowVideoModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {translateUi("Tu publicación pasará por aprobación rápida de un Admin antes de hacerse pública.")}</p>

            <form onSubmit={handleCreateVideoPost} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder={translateUi("Título del vuelo o sesión")}
                value={cineTitle}
                onChange={(e) => setCineTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-sm text-white"
              />
              <input
                type="url"
                required
                placeholder={translateUi("Link de YouTube, Instagram Reel o Drive")}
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
                      <option value="Montaña & Naturaleza">{translateUi("Montaña & Naturaleza")}</option>
                      <option value="Chase & Acción">{translateUi("Chase & Acción")}</option>
                      <option value="Long Range">{translateUi("Vuelo de largo alcance")}</option>
                      <option value="Cinewhoop Comercial">{translateUi("Cinewhoop Comercial")}</option>
                    </>
                  ) : (
                    <>
                      <option value="Sesión en Spot">{translateUi("Sesión en Spot")}</option>
                      <option value="Freestyle Raw">{translateUi("Freestyle sin editar")}</option>
                      <option value="Crash & Rescate">{translateUi("Crash & Rescate")}</option>
                      <option value="Review / Setup">{translateUi("Reseña / Configuración")}</option>
                    </>
                  )}
                </select>
                <input
                  type="text"
                  required
                  placeholder={translateUi("Drone (ej. 5” O3 / Avata 2)")}
                  value={cineDrone}
                  onChange={(e) => setCineDrone(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                placeholder={translateUi("Nombre del Spot (opcional)")}
                value={cineSpot}
                onChange={(e) => setCineSpot(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#050914] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#00FF88] py-2.5 text-sm font-extrabold text-[#050914] hover:bg-[#33ff9f]"
              >
                {translateUi("Enviar a Revisión de Admin")}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
