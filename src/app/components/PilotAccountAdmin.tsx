'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useLanguage } from './LanguageProvider';

type Account = {
  pilot_id: string;
  founder: boolean;
  state: 'active' | 'suspended' | 'blocked' | 'archived';
  suspended_until: string | null;
  can_manage: boolean;
  can_change_role: boolean;
};
type Recovery = { request_id: string; legacy_id: string; pilot_name: string; contact_email: string };
type Audit = { event_id: string; administrator: string; target: string; action: string; recorded_at: string };
type Pilot = { id: string; nombre_piloto: string; legacy_id: string; role?: string };
type Action = 'suspend' | 'block' | 'reactivate' | 'archive' | 'promote' | 'demote';

const accountLabels = { active: 'Activa', suspended: 'Suspendida', blocked: 'Bloqueada', archived: 'Archivada' } as const;
const actionLabels = {
  suspend: 'Suspender', block: 'Bloquear', reactivate: 'Reactivar', archive: 'Archivar cuenta',
  promote: 'Hacer Admin', demote: 'Quitar Admin', recovery_approved: 'Recuperación aprobada',
  recovery_rejected: 'Recuperación rechazada', recovery_used: 'Perfil histórico recuperado',
} as const;

async function fetchAccountAdmin() {
  const [accounts, requests, audit] = await Promise.all([
    supabase.rpc('nebula_pilot_accounts'),
    supabase.rpc('nebula_pilot_recovery_queue'),
    supabase.rpc('nebula_pilot_audit'),
  ]);
  if (accounts.error || requests.error || audit.error) throw new Error('Pilot management unavailable');
  return { accounts: accounts.data as Account[], requests: requests.data as Recovery[], audit: audit.data as Audit[] };
}

export default function PilotAccountAdmin({ pilots, refreshPilots }: { pilots: Pilot[]; refreshPilots: () => Promise<void> }) {
  const { lang, dict, translateUi } = useLanguage();
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchAccountAdmin>> | null>(null);
  const [targetId, setTargetId] = useState('');
  const [until, setUntil] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [delivery, setDelivery] = useState<{ email: string; code: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAccountAdmin().then(
      next => { if (active) { setData(next); setError(false); } },
      () => { if (active) { setData(null); setError(true); } },
    );
    return () => { active = false; };
  }, [revision]);

  const target = data?.accounts.find(account => account.pilot_id === targetId);
  const targetPilot = pilots.find(pilot => pilot.id === targetId);
  const founderEnrolled = data?.accounts.some(account => account.founder);
  const pilotLabel = (id: string) => pilots.find(pilot => pilot.id === id)?.nombre_piloto ?? id;
  const dateLabel = (value: string) => new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

  const run = async (operation: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await operation();
      setData(await fetchAccountAdmin());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const manage = (action: Action) => {
    if (!target || !targetPilot) return;
    const date = new Date(until);
    if (action === 'suspend' && (!until || !Number.isFinite(date.getTime()))) {
      setError(true);
      return;
    }
    const confirmation = action === 'archive'
      ? translateUi('¿Archivar la cuenta? El historial del piloto se conservará.')
      : translateUi('¿Confirmar el cambio de cuenta?');
    if (!window.confirm(confirmation)) return;
    void run(async () => {
      const { error } = await supabase.rpc('nebula_manage_pilot', {
        p_pilot_id: target.pilot_id, p_action: action, p_until: action === 'suspend' ? date.toISOString() : null,
      });
      if (error) throw error;
      if (action === 'promote' || action === 'demote') await refreshPilots();
    });
  };

  const review = (request: Recovery, approve: boolean) => {
    if (delivery || !window.confirm(translateUi(approve ? '¿Aprobar esta solicitud de recuperación?' : '¿Rechazar esta solicitud de recuperación?'))) return;
    void run(async () => {
      const { data, error } = await supabase.rpc('nebula_review_pilot_recovery', { p_request_id: request.request_id, p_approve: approve });
      if (error) throw error;
      if (approve) {
        if (typeof data !== 'string') throw new Error('Recovery code unavailable');
        setDelivery({ email: request.contact_email, code: data });
        setCopied(false);
      }
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-[#091124] p-4 text-sm text-slate-200">
      <h3 className="font-bold">{translateUi('Gestión de cuentas de pilotos')}</h3>
      {error && <p role="alert" className="text-amber-300">{dict.auth.failure} <button type="button" className="underline" onClick={() => setRevision(value => value + 1)}>{dict.common.retry}</button></p>}
      {!data && !error && <p role="status">{dict.common.syncing}</p>}
      {data && <>
        {!founderEnrolled && <p role="status" className="text-amber-200">{translateUi('La gestión de cuentas requiere verificar al administrador fundador.')}</p>}
        <label className="block">{translateUi('Seleccionar piloto')}
          <select value={targetId} onChange={event => { setTargetId(event.target.value); setUntil(''); }} className="block w-full rounded-lg bg-[#050914] p-2">
            <option value="">{translateUi('Seleccionar piloto')}</option>
            {pilots.map(pilot => <option key={pilot.id} value={pilot.id}>{pilot.legacy_id} · {pilot.nombre_piloto}</option>)}
          </select>
        </label>
        {target && <p>{target.founder ? translateUi('Administrador fundador') : translateUi(accountLabels[target.state])}{target.suspended_until && ` · ${dateLabel(target.suspended_until)}`}</p>}
        <div className="flex flex-wrap items-end gap-3">
          {target?.can_manage && <>
            {target.state === 'active' && <>
              <label>{translateUi('Suspender hasta')}<input type="datetime-local" value={until} onChange={event => setUntil(event.target.value)} className="block rounded-lg bg-[#050914] p-2" /></label>
              <button className="underline" disabled={busy || !until} onClick={() => manage('suspend')}>{translateUi(actionLabels.suspend)}</button>
            </>}
            {target.state !== 'blocked' && <button className="underline" disabled={busy} onClick={() => manage('block')}>{translateUi(actionLabels.block)}</button>}
            {target.state !== 'active' && <button className="underline" disabled={busy} onClick={() => manage('reactivate')}>{translateUi(actionLabels.reactivate)}</button>}
            {target.state === 'blocked' && targetPilot?.role === 'pilot' && <button className="text-red-300 underline" disabled={busy} onClick={() => manage('archive')}>{translateUi(actionLabels.archive)}</button>}
          </>}
          {target?.can_change_role && (target.state === 'active' || targetPilot?.role === 'admin') &&
            <button className="underline" disabled={busy} onClick={() => manage(targetPilot?.role === 'admin' ? 'demote' : 'promote')}>
              {translateUi(targetPilot?.role === 'admin' ? actionLabels.demote : actionLabels.promote)}
            </button>}
        </div>
        <h4 className="font-bold">{translateUi('Solicitudes de recuperación')}</h4>
        {data.requests.length === 0 && <p>{translateUi('No hay solicitudes pendientes.')}</p>}
        {data.requests.map(request => <div key={request.request_id} className="space-y-2 rounded-lg bg-[#050914] p-3">
          <p>{request.legacy_id} · {request.pilot_name}</p>
          <p className="break-all">{request.contact_email}</p>
          <div className="flex flex-wrap gap-4">
            <button className="underline" disabled={busy || !!delivery} onClick={() => review(request, true)}>{translateUi('Aprobar')}</button>
            <button className="underline" disabled={busy || !!delivery} onClick={() => review(request, false)}>{translateUi('Rechazar')}</button>
          </div>
        </div>)}
        {delivery && <div className="space-y-2 rounded-lg border border-emerald-400/40 p-3">
          <p>{translateUi('Comparte el código por un canal privado con el correo verificado. Vence en siete días.')}</p>
          <p className="break-all">{delivery.email}</p>
          <code className="block select-all break-all">{delivery.code}</code>
          <div className="flex flex-wrap gap-4">
            <button className="underline" onClick={() => {
              void navigator.clipboard.writeText(delivery.code).then(() => setCopied(true), () => setError(true));
            }}>{dict.auth.copy}</button>
            {copied && <span role="status">{dict.auth.copied}</span>}
            <button className="underline" onClick={() => { setDelivery(null); setCopied(false); }}>{dict.auth.dismiss}</button>
          </div>
        </div>}
        <details>
          <summary>{translateUi('Auditoría de acciones administrativas')}</summary>
          {data.audit.length === 0 && <p>{translateUi('No hay acciones registradas.')}</p>}
          <ul className="space-y-2">
            {data.audit.map(entry => <li key={entry.event_id} className="break-words">
              {dateLabel(entry.recorded_at)} · {pilotLabel(entry.administrator)} · {translateUi(actionLabels[entry.action as keyof typeof actionLabels] ?? entry.action)} · {pilotLabel(entry.target)}
            </li>)}
          </ul>
        </details>
      </>}
    </section>
  );
}
