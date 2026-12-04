'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DICT, type Lang } from '../lib/i18n';
import { EN_INTERFACE_COPY } from '../lib/interfaceCopy';
import { useBrowserReady } from '../lib/useBrowserReady';

const interfaceCopy = {
  es: (source: string) => source,
  en: (source: string) => {
    const key = source.trim().replace(/\s+/g, ' ');
    if (!Object.hasOwn(EN_INTERFACE_COPY, key)) return source;
    const start = source.length - source.trimStart().length;
    const end = source.trimEnd().length;
    return source.slice(0, start) + EN_INTERFACE_COPY[key] + source.slice(end);
  },
};
const KEY = 'nebula-language';
const LanguageContext = createContext<{lang: Lang; setLang: (lang: Lang) => void} | null>(null);
export default function LanguageProvider({children}: {children: ReactNode}) {
  const [lang, update] = useState<Lang>('es');
  const [initialized, setInitialized] = useState(false);
  const browserReady = useBrowserReady();
  if (browserReady && !initialized) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* Storage may be blocked. */ }
    const initial = saved === 'es' || saved === 'en' ? saved : navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es';
    update(initial);
    setInitialized(true);
  }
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
  const translateUi = interfaceCopy[context.lang];
  const formatUi = (source: string, ...values: (string | number)[]) =>
    translateUi(source).replace(/\{(\d+)\}/g, (token, index: string) => String(values[Number(index)] ?? token));
  return {...context, dict: DICT[context.lang], translateUi, formatUi};
}
