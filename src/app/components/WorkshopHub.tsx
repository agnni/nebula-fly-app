'use client';

import { GraduationCap, Cpu, Gamepad2, Wrench, Calculator, BookOpen, Settings } from 'lucide-react';
import type { Lang } from '../lib/i18n';

const modules = [
  { id: 'learning', icon: GraduationCap, es: ['Academia', 'Fundamentos y rutas de aprendizaje'], en: ['Academy', 'Fundamentals and learning paths'], ready: true },
  { id: 'components', icon: Cpu, es: ['Componentes', 'Hardware, compatibilidad y ensamblaje'], en: ['Components', 'Hardware, compatibility and assembly'], ready: true },
  { id: 'simulators', icon: Gamepad2, es: ['Simuladores', 'Entrenamiento virtual y práctica'], en: ['Simulators', 'Virtual training and practice'], ready: true },
  { id: 'workshop', icon: Settings, es: ['Configuradores', 'Firmware, radio, ESC y video'], en: ['Configurators', 'Firmware, radio, ESC and video'], ready: true },
  { id: 'calculators', icon: Calculator, es: ['Calculadoras', 'Herramientas de ingeniería FPV'], en: ['Calculators', 'FPV engineering tools'], ready: true },
  { id: 'diagnostics', icon: Wrench, es: ['Diagnóstico y mantenimiento', 'Prevención y resolución de problemas'], en: ['Diagnostics and maintenance', 'Prevention and troubleshooting'], ready: false },
  { id: 'library', icon: BookOpen, es: ['Biblioteca técnica', 'Documentación, referencias y glosario'], en: ['Technical library', 'Documentation, references and glossary'], ready: false },
] as const;
export type WorkshopTab = 'workshop' | 'simulators' | 'calculators' | 'learning' | 'components';
export default function WorkshopHub({ active, onChange, lang = 'es' }: { active: WorkshopTab; onChange: (tab: WorkshopTab) => void; lang?: Lang }) {
  return <div className="rounded-2xl border border-[#00FF88]/25 bg-gradient-to-r from-[#091124] via-[#0d1936] to-[#06221c] p-5 sm:p-6">
    <h2 className="text-2xl font-black text-white">{lang === 'en' ? 'FPV Workshop & Academy' : 'Taller y Academia FPV'}</h2>
    <p className="mt-2 text-sm text-slate-300">{lang === 'en' ? 'Learn, practice and configure your equipment in one place.' : 'Aprende, practica y configura tu equipo desde un mismo espacio.'}</p>
    <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label={lang === 'en' ? 'Workshop areas' : 'Áreas de Taller y Academia'}>
      {modules.map(item => {
        const Icon = item.icon;
        const selected = active === item.id;
        return <button key={item.id} type="button" disabled={!item.ready} aria-pressed={selected} onClick={() => { if (item.ready) onChange(item.id); }} className={`flex min-h-24 items-start gap-3 rounded-xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-[#00FF88] ${selected ? 'border-[#00FF88] bg-[#00FF88]/10' : 'border-white/10 bg-[#091124]'} ${item.ready ? 'hover:border-[#00FF88]/60' : 'cursor-not-allowed opacity-70'}`}>
          <Icon className="mt-1 h-5 w-5 shrink-0 text-[#00FF88]" />
          <span className="min-w-0"><span className="block text-sm font-black text-white">{item[lang][0]}</span><span className="mt-1 block text-xs text-slate-300">{item[lang][1]}</span>{!item.ready && <span className="mt-2 block text-[10px] font-bold uppercase tracking-wide text-slate-400">{lang === 'en' ? 'In development' : 'En desarrollo'}</span>}</span>
        </button>;
      })}
    </div>
  </div>;
}
