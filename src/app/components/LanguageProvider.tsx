'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DICT, type Lang } from '../lib/i18n';
const KEY = 'nebula-language';
const LanguageContext = createContext<{lang: Lang; setLang: (lang: Lang) => void} | null>(null);
export default function LanguageProvider({children}: {children: ReactNode}) {
  const [lang, update] = useState<Lang>('es');
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* Storage may be blocked. */ }
    const initial = saved === 'es' || saved === 'en' ? saved : navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es';
    update(initial);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (next: Lang) => {
    update(next);
    try { localStorage.setItem(KEY, next); } catch { /* Session preference still works. */ }
  };
  return <LanguageContext.Provider value={{lang, setLang}}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('LanguageProvider is missing');
  return {...context, dict: DICT[context.lang]};
}
