'use client';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from './LanguageProvider';
import { Globe, ChevronDown, Check } from 'lucide-react';
export default function LanguageSelector() {
  const {lang,setLang,dict} = useLanguage();
  const [open,setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown',outside);
    return () => document.removeEventListener('pointerdown',outside);
  },[open]);
  return <div ref={root} className="relative shrink-0" onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape' && open){e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
    <button ref={trigger} type="button" aria-label={dict.common.language} aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-[#091124] px-2.5 py-1.5 text-xs font-bold text-white hover:border-emerald-400/60 focus-visible:outline-2 focus-visible:outline-[#00FF88]">
      <Globe aria-hidden="true" className="h-3.5 w-3.5 text-[#00FF88]"/>{lang.toUpperCase()}<ChevronDown aria-hidden="true" className={`h-3 w-3 text-slate-400 transition-transform ${open?'rotate-180':''}`}/>
    </button>
    {open && <div role="group" aria-label={dict.common.language} className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-emerald-400/25 bg-[#101a2a] p-1.5 shadow-2xl">
      <p className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{dict.common.language}</p>
      {(['es','en'] as const).map(code=><button key={code} type="button" lang={code} aria-pressed={lang===code} onClick={()=>{setLang(code);setOpen(false);trigger.current?.focus();}} className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs font-bold focus-visible:outline-2 focus-visible:outline-[#00FF88] ${lang===code?'bg-emerald-400/10 text-[#00FF88]':'text-slate-200 hover:bg-white/10'}`}><span className="rounded border border-current px-1 py-0.5 text-[10px]">{code.toUpperCase()}</span><span className="flex-1">{code==='es'?'Español':'English'}</span>{lang===code && <Check aria-hidden="true" className="h-4 w-4"/>}</button>)}
    </div>}
  </div>;
}
