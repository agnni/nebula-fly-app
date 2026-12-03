'use client';
import {useState} from 'react';
import RateLab from './RateLab';
import BatteryCalculator from './BatteryCalculator';
import {engineeringHelp} from '../lib/engineeringHelp';
import {tools} from '../lib/engineeringMath';
import {useLanguage} from './LanguageProvider';
import {label} from '../lib/engineeringI18n';
const names=['Rate Lab','Battery Lab','Propulsion Lab','Power Lab','Camera Lab','RF Lab'];
export default function EngineeringLab(){
 const [tab,T]=useState(0);
 const {lang}=useLanguage();
 const [values,V]=useState<Record<string,string>>({});
 const tr=(es:string,en:string)=>label(lang,es,en);
 return <section className="space-y-3 text-slate-200"><header className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-black text-cyan-400">NEBULA ENGINEERING LAB</p><h2 className="text-xl font-black text-white">{tr('Herramientas de ingeniería FPV','FPV engineering tools')}</h2></div></header>
 <nav aria-label={tr('Laboratorios','Labs')} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{names.map((n,i)=><button type="button" key={n} aria-pressed={tab===i} onClick={()=>T(i)} className={`rounded-xl border p-2 text-sm font-bold ${tab===i?'border-emerald-400 bg-emerald-400/10 text-emerald-300':'border-white/10 bg-[#091124]'}`}>{n}</button>)}</nav>
 {lang==='en'&&tab<2&&<p className="text-xs text-amber-200">This existing lab is currently in Spanish. English localization is pending.</p>}
 <div hidden={tab!==0}><RateLab /></div><div hidden={tab!==1}><BatteryCalculator /></div>
 {tab>=2&&<div className="grid gap-3 lg:grid-cols-2">{tools.filter(t=>t.group===tab).map(t=>{const nums=t.fields.map((f,i)=>{const s=values[`${t.id}:${i}`]??String(f.initial);return s.trim()?Number(s):NaN;});const valid=nums.every((n,i)=>Number.isFinite(n)&&n>=t.fields[i].min&&n<=t.fields[i].max);const result=valid?t.calc(nums):NaN;return <article key={t.id} className="space-y-3 rounded-2xl border border-white/10 bg-[#091124] p-3"><h3 className="font-bold text-white">{tr(...t.title)}</h3><div className="grid grid-cols-2 gap-2">{t.fields.map((f,i)=><label key={i} className="min-w-0 text-xs">{tr(...f.name)}<input type="number" min={f.min} max={f.max} step="any" value={values[`${t.id}:${i}`]??String(f.initial)} onChange={e=>V(old=>({...old,[`${t.id}:${i}`]:e.target.value}))} className="mt-1 w-full rounded-lg border border-white/15 bg-[#080e1c] p-2 text-white"/></label>)}</div><details className="text-xs text-slate-300"><summary className="cursor-pointer text-cyan-300">ⓘ {tr('Ayuda','Help')}</summary><ul className="mt-2 space-y-2 rounded-lg bg-slate-800/60 p-3">{(engineeringHelp[t.id] ?? []).map((pair,i)=><li key={i}>{tr(...pair)}</li>)}</ul></details><output className="block rounded-lg bg-emerald-400/10 p-3 text-xl font-bold text-emerald-300">{Number.isFinite(result)?`${new Intl.NumberFormat(lang==='es'?'es-MX':'en-US',{maximumFractionDigits:2}).format(result)} ${t.unit}`:tr('Revisa los valores','Check input values')}</output><details className="text-xs text-slate-300"><summary className="cursor-pointer text-cyan-300">{tr('Fórmula y limitaciones','Formula and limitations')}</summary><p className="mt-2 break-words font-mono">{t.formula}</p><p className="mt-2">{tr(...t.note)}</p></details></article>;})}</div>}
 </section>;
}
