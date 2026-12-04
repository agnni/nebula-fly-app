'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLanguage } from './LanguageProvider';
import { ANALYTICS_ORIGIN, CLIENT_ID_PATTERN, isAnalyticsModule } from '../lib/analytics';
import { useBrowserReady } from '../lib/useBrowserReady';

type Choice = 'accepted' | 'rejected' | null;

const CHOICE_KEY = 'nebula-analytics-consent-v1';
const CLIENT_KEY = 'nebula-analytics-client-v1';
const CHOICE_EVENT = 'nebula-analytics-choice';
const PANEL_ID = 'analytics-preferences';
let temporaryChoice: Choice | undefined;

const copy = {
  es: {
    title: 'Analítica opcional',
    message: 'Con tu permiso medimos visitas y aperturas de módulos con Google Analytics. Puedes cambiar tu decisión en Privacidad.',
    accept: 'Aceptar',
    reject: 'Rechazar',
    settings: 'Cambiar preferencias de analítica',
    notice: 'Aviso de privacidad de analítica',
    details: 'Si aceptas, Nebula Fly envía a Google Analytics 4 la visita a la portada, las aperturas de módulos públicos y un identificador aleatorio de analítica. No enviamos la dirección IP de tu navegador, datos de tu cuenta, ubicaciones precisas, las direcciones que visitas ni el sitio del que vienes. Los eventos no se usan para publicidad personalizada. Guardamos tu decisión en este navegador y puedes retirarla aquí en cualquier momento.',
    google: 'Privacidad de Google',
  },
  en: {
    title: 'Optional analytics',
    message: 'With your permission, Google Analytics measures visits and module openings. You can change your choice in Privacy.',
    accept: 'Accept',
    reject: 'Reject',
    settings: 'Change analytics preferences',
    notice: 'Analytics privacy notice',
    details: 'If you accept, Nebula Fly sends Google Analytics 4 the homepage visit, public module openings, and a random analytics identifier. We do not send your browser IP address, account data, precise locations, the addresses you visit, or the site you came from. Events are not used for personalized advertising. Your choice is stored in this browser and can be withdrawn here at any time.',
    google: 'Google privacy policy',
  },
};

function readChoice(): Choice {
  if (temporaryChoice !== undefined) return temporaryChoice;
  try {
    const stored = localStorage.getItem(CHOICE_KEY);
    return stored === 'accepted' || stored === 'rejected' ? stored : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CHOICE_KEY || event.key === null) {
      temporaryChoice = undefined;
      onChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHOICE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CHOICE_EVENT, onChange);
  };
}

function saveChoice(choice: Exclude<Choice, null>) {
  try {
    localStorage.setItem(CHOICE_KEY, choice);
    if (choice === 'rejected') localStorage.removeItem(CLIENT_KEY);
    temporaryChoice = undefined;
  } catch {
    temporaryChoice = choice;
  }
  window.dispatchEvent(new Event(CHOICE_EVENT));
}

function analyticsClientId() {
  const generated = Array.from(crypto.getRandomValues(new Uint32Array(2)), number => number + 1).join('.');
  try {
    const existing = localStorage.getItem(CLIENT_KEY);
    if (existing && CLIENT_ID_PATTERN.test(existing)) return existing;
    localStorage.setItem(CLIENT_KEY, generated);
  } catch { /* Use a document-scoped identifier when storage is blocked. */ }
  return generated;
}

export default function AnalyticsConsent({ enabled }: { enabled: boolean }) {
  const { lang } = useLanguage();
  const text = copy[lang];
  const ready = useBrowserReady();
  const stored = useSyncExternalStore(subscribe, readChoice, () => null);
  const available = ready && enabled && window.location.origin === ANALYTICS_ORIGIN;
  const choice = available ? stored : null;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const pageViewSent = useRef(false);
  const client = useRef<string | null>(null);

  useEffect(() => {
    if (choice !== 'accepted') {
      client.current = null;
      return;
    }
    const send = (name: 'page_view' | 'module_open', moduleName?: string) => {
      if (readChoice() !== 'accepted') return;
      client.current ??= analyticsClientId();
      void fetch('/api/analytics', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, moduleName, clientId: client.current }),
      }).catch(() => {});
    };

    if (!pageViewSent.current) {
      pageViewSent.current = true;
      send('page_view');
    }
    const onClick = (event: MouseEvent) => {
      if (!event.isTrusted || !(event.target instanceof Element)) return;
      const section = event.target.closest('[data-nebula-analytics-module]')?.getAttribute('data-nebula-analytics-module');
      if (section && isAnalyticsModule(section)) send('module_open', section);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [choice]);

  const showPanel = available && (choice === null || settingsOpen);
  const changeChoice = (next: Exclude<Choice, null>) => {
    if (next === 'rejected') client.current = null;
    saveChoice(next);
    setSettingsOpen(false);
  };

  return (
    <>
      {showPanel && (
        <aside id={PANEL_ID} aria-labelledby="analytics-title" className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-sm rounded-2xl border border-sky-400/25 bg-[#091124] px-4 py-3 text-sm text-slate-200 shadow-xl md:inset-x-auto md:right-4 md:bottom-4">
          <h2 id="analytics-title" className="font-semibold text-white">{text.title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{text.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => changeChoice('accepted')} className="min-h-10 rounded-lg border border-[#00FF88]/60 px-3 py-1.5 font-semibold text-[#00FF88] hover:bg-[#00FF88]/10">{text.accept}</button>
            <button type="button" onClick={() => changeChoice('rejected')} className="min-h-10 rounded-lg border border-slate-500 px-3 py-1.5 font-semibold text-slate-100 hover:bg-white/10">{text.reject}</button>
          </div>
        </aside>
      )}
      <footer className="border-t border-sky-400/15 bg-[#050914] px-4 pt-3 pb-20 text-xs text-slate-300 md:pb-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start gap-x-5 gap-y-2">
          <details className="max-w-2xl">
            <summary className="cursor-pointer text-slate-200">{text.notice}</summary>
            <p className="mt-2 leading-relaxed">{text.details}</p>
            <a className="mt-2 inline-block text-sky-300 underline" href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">{text.google}</a>
          </details>
          {available && (
            <button type="button" onClick={() => setSettingsOpen(true)} aria-controls={PANEL_ID} aria-expanded={showPanel} className="text-sky-300 underline">{text.settings}</button>
          )}
        </div>
      </footer>
    </>
  );
}
