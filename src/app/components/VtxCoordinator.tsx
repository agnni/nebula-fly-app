
'use client';

import { useState } from 'react';
import {
  ANALOG_CHANNELS,
  ANALOG_LOWBAND_CHANNELS,
  DJI_MODELS,
  DJI_GOGGLES,
  DJI_COMPATIBILITY,
  VTX_SYSTEM_LABELS,
  WALKSNAIL_RACING_CHANNELS,
  HDZERO_CHANNELS,
  getDjiBandwidths,
  getDjiChannels,
  getDjiAutoChannel,
  getLegacyDigitalChannels,
  getCustomChannel,
  getFrequencyRange,
  compareChannels,
  type VtxChannel,
  type VtxSystem,
  type DjiModel,
  type DjiGoggles,
  type LegacyRegion,
} from '../lib/vtxCatalog';

export type Reservation = {
  ownerId?: string;
  channel: VtxChannel;
  pilot: string;
  power: string;
};

export default function VtxCoordinator({
  lang = 'es', shared,
}: {
  lang?: 'es' | 'en';
  shared?: { reservations: Reservation[]; pilotName: string; pilotId: string | null; host: boolean; blocked: boolean; pending: boolean; reserve: (channel: VtxChannel, power: string) => Promise<boolean>; release: (id: string) => Promise<boolean> };
}) {
  const en = lang === 'en';
  const t = (es: string, english: string) =>
    en ? english : es;

  const [system, setSystem] =
    useState<VtxSystem>('analog');

  const [band, setBand] = useState('R');
  const [model, setModel] = useState<DjiModel>('O4_PRO');
  const [goggles, setGoggles] =
    useState<DjiGoggles>('GOGGLES_3');

  const [bandwidth, setBandwidth] = useState(20);
  const [region, setRegion] =
    useState<LegacyRegion>('FCC');

  const [mode, setMode] = useState('standard');
  const [power, setPower] = useState('auto');
  const [pilot, setPilot] = useState('');
  const [customFrequency, setCustomFrequency] =
    useState(5800);

  const [customBandwidth, setCustomBandwidth] =
    useState(20);

  const [selectedId, setSelectedId] = useState('');
  const [localReservations, setReservations] =
    useState<Reservation[]>([]);

  const reservations = shared ? shared.reservations : localReservations;
  const disabled = !!shared && (shared.blocked || shared.pending);
  let channels: VtxChannel[] = [];

  if (system === 'analog') {
    channels = [
      ...ANALOG_CHANNELS,
      ...ANALOG_LOWBAND_CHANNELS,
    ].filter(c => c.id.startsWith(band));
  }

  if (system === 'dji') {
    channels =
      mode === 'legacy'
        ? getLegacyDigitalChannels('dji', region)
        : [
            ...getDjiChannels(model, goggles, bandwidth),
            getDjiAutoChannel(model),
          ];
  }

  if (system === 'walksnail') {
    channels =
      mode === 'racing'
        ? WALKSNAIL_RACING_CHANNELS
        : getLegacyDigitalChannels('walksnail', region);
  }

  if (system === 'hdzero') {
    channels = HDZERO_CHANNELS;
  }

  if (system === 'custom') {
    const custom = getCustomChannel(
      customFrequency,
      customBandwidth
    );
    channels = custom ? [custom] : [];
  }

  const selected =
    channels.find(c => c.id === selectedId) ??
    channels[0];

  const selectedRange =
    selected ? getFrequencyRange(selected) : null;

  const control =
    'w-full min-w-0 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white';

  const reserve = () => {
    if (!selected || disabled) return;

    if (
      reservations.some(
        r => r.channel.id === selected.id
      )
    ) return;

    if (shared) { void shared.reserve(selected, power); return; }
    setReservations(previous => [
      ...previous,
      {
        channel: selected,
        pilot: pilot.trim() || t('Yo', 'Me'),
        power,
      },
    ]);
  };

  const spectrumMin = 5000;
  const spectrumMax = 6100;
  const spectrumWidth = spectrumMax - spectrumMin;

  const position = (frequency: number) =>
    ((frequency - spectrumMin) / spectrumWidth) * 100;

  return (
    <section className="space-y-5 rounded-2xl border border-white/10 bg-slate-950 p-4 text-white">

      <header>
        <p className="text-xs font-bold tracking-widest text-emerald-400">
          NEBULA RF PLANNER
        </p>

        <h2 className="mt-1 text-xl font-bold">
          {t('Coordinador VTX', 'VTX Coordinator')} · {shared ? shared.blocked ? t('Sin conexión / cerrada', 'Offline / closed') : t('En vivo', 'Live') : t('Individual', 'Solo')}
        </h2>

        <p className="mt-1 text-xs text-slate-400">
          {t(
            'Planificación de frecuencias analógicas y digitales',
            'Analog and digital frequency planning'
          )}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(Object.keys(VTX_SYSTEM_LABELS) as VtxSystem[])
          .map(item => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setSystem(item);
                setMode('standard');
                setSelectedId('');
              }}
              className={`rounded-lg border p-3 text-xs font-bold ${
                system === item
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-400'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              {item === 'analog'
                ? t('Analógico', 'Analog')
                : item === 'custom'
                  ? t('Manual', 'Custom')
                  : VTX_SYSTEM_LABELS[item]}
            </button>
          ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

        {system === 'analog' && (
          <label className="space-y-1 text-xs">
            {t('Banda', 'Band')}
            <select
              className={control}
              value={band}
              onChange={e => setBand(e.target.value)}
            >
              {['R', 'A', 'B', 'E', 'F', 'L'].map(b => (
                <option key={b} value={b}>
                  {b === 'R' ? 'Raceband' :
                    b === 'L' ? 'Lowband' : `Band ${b}`}
                </option>
              ))}
            </select>
          </label>
        )}

        {system === 'dji' && (
          <>
            <label className="space-y-1 text-xs">
              {t('Generación', 'Generation')}
              <select
                className={control}
                value={mode}
                onChange={e => setMode(e.target.value)}
              >
                <option value="standard">O3 / O4</option>
                <option value="legacy">Air Unit / Vista / Link</option>
              </select>
            </label>

            {mode !== 'legacy' && (
              <>
                <label className="space-y-1 text-xs">
                  {t('Unidad aérea', 'Air unit')}
                  <select
                    className={control}
                    value={model}
                    onChange={e => {
                      const next = e.target.value as DjiModel;
                      setModel(next);
                      setGoggles(DJI_COMPATIBILITY[next][0]);
                      setBandwidth(20);
                    }}
                  >
                    {(Object.keys(DJI_MODELS) as DjiModel[])
                      .map(m => (
                        <option key={m} value={m}>
                          {DJI_MODELS[m]}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  Goggles
                  <select
                    className={control}
                    value={goggles}
                    onChange={e => {
                      setGoggles(e.target.value as DjiGoggles);
                      setBandwidth(20);
                    }}
                  >
                    {DJI_COMPATIBILITY[model].map(g => (
                      <option key={g} value={g}>
                        {DJI_GOGGLES[g]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  {t('Ancho de canal', 'Channel width')}
                  <select
                    className={control}
                    value={bandwidth}
                    onChange={e =>
                      setBandwidth(Number(e.target.value))
                    }
                  >
                    {getDjiBandwidths(model, goggles).map(b => (
                      <option key={b} value={b}>
                        {b} MHz
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </>
        )}

        {system === 'walksnail' && (
          <label className="space-y-1 text-xs">
            {t('Modo', 'Mode')}
            <select
              className={control}
              value={mode}
              onChange={e => setMode(e.target.value)}
            >
              <option value="standard">{t('Estándar', 'Standard')}</option>
              <option value="racing">{t('Carrera', 'Racing')}</option>
            </select>
          </label>
        )}

        {((system === 'dji' && mode === 'legacy') ||
          (system === 'walksnail' && mode === 'standard')) && (
          <label className="space-y-1 text-xs">
            {t('Perfil técnico regional', 'Regional technical profile')}
            <select
              className={control}
              value={region}
              onChange={e =>
                setRegion(e.target.value as LegacyRegion)
              }
            >
              <option value="FCC">FCC</option>
              <option value="CE_SRRC">CE / SRRC</option>
              <option value="MIC">MIC</option>
            </select>
          </label>
        )}

        {system === 'custom' && (
          <>
            <label className="space-y-1 text-xs">
              {t('Frecuencia central', 'Center frequency')} (MHz)
              <input
                className={control}
                type="number"
                step="0.5"
                value={customFrequency}
                onChange={e =>
                  setCustomFrequency(Number(e.target.value))
                }
              />
            </label>

            <label className="space-y-1 text-xs">
              {t('Ancho de canal', 'Channel width')} (MHz)
              <input
                className={control}
                type="number"
                step="0.5"
                value={customBandwidth}
                onChange={e =>
                  setCustomBandwidth(Number(e.target.value))
                }
              />
            </label>
          </>
        )}

        <label className="space-y-1 text-xs">
          {t('Potencia declarada', 'Declared power')}
          <select
            className={control}
            value={power}
            onChange={e => setPower(e.target.value)}
          >
            <option value="auto">Auto / N/D</option>
            <option value="pit">Pit Mode</option>
            {[25, 50, 100, 200, 250, 400, 500, 600,
              700, 800, 1000, 1200, 1600, 2000, 2500]
              .map(p => (
                <option key={p} value={`${p} mW`}>
                  {p} mW
                </option>
              ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {channels.map(channel => {
          const reserved = reservations.some(
            r => r.channel.id === channel.id
          );

          const conflicts = reservations.map(
            r => compareChannels(channel, r.channel)
          );

          const overlap = conflicts.some(
            c => c.status === 'collision' ||
                 c.status === 'overlap'
          );

          const adjacent = conflicts.some(
            c => c.status === 'adjacent'
          );

          const unknown =
            !getFrequencyRange(channel) ||
            conflicts.some(c => c.status === 'unknown');

          const color = reserved
            ? 'border-red-500/60 text-red-400'
            : overlap || adjacent
              ? 'border-amber-500/60 text-amber-400'
              : unknown
                ? 'border-slate-500 text-slate-300'
                : 'border-emerald-500/30 text-emerald-400';

          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => setSelectedId(channel.id)}
              className={`rounded-xl border bg-white/5 p-3 text-left ${color} ${
                selected?.id === channel.id
                  ? 'ring-2 ring-cyan-400'
                  : ''
              }`}
            >
              <div className="break-words text-xs font-bold">
                {channel.label}
              </div>

              <div className="mt-1 text-sm font-mono">
                {channel.centerMHz ?? 'Auto'} MHz
              </div>

              <div className="mt-1 text-[10px]">
                {reserved
                  ? t('RESERVADO', 'RESERVED')
                  : overlap
                    ? t('SOLAPAMIENTO', 'OVERLAP')
                    : adjacent
                      ? t('CANAL CERCANO', 'ADJACENT')
                      : unknown
                        ? t('INDETERMINADO', 'UNKNOWN')
                        : t('SIN CRUCE NOMINAL', 'NO NOMINAL OVERLAP')}
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-white/10 bg-black/30 p-3">

        <h3 className="text-sm font-bold">
          {t('Espectro nominal', 'Nominal spectrum')}
        </h3>

        <div className="relative mt-4 h-24 overflow-hidden rounded-lg border border-white/10">

          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              className="absolute inset-y-0 border-l border-white/10"
              style={{ left: `${i / 11 * 100}%` }}
            />
          ))}

          {reservations.map(r => {
            const range = getFrequencyRange(r.channel);
            if (!range) return null;

            return (
              <div
                key={r.channel.id}
                title={`${r.pilot}: ${r.channel.label}`}
                className="absolute top-2 h-8 rounded border border-red-400 bg-red-500/30"
                style={{
                  left: `${position(range.min)}%`,
                  width: `${(range.max - range.min) / spectrumWidth * 100}%`,
                }}
              />
            );
          })}

          {selectedRange && (
            <div
              className="absolute bottom-2 h-8 rounded border border-cyan-400 bg-cyan-500/40"
              style={{
                left: `${position(selectedRange.min)}%`,
                width: `${(selectedRange.max - selectedRange.min) / spectrumWidth * 100}%`,
              }}
            />
          )}
        </div>

        <div className="mt-2 flex justify-between text-[10px] text-slate-400">
          <span>5000</span>
          <span>5250</span>
          <span>5500</span>
          <span>5750</span>
          <span>6100 MHz</span>
        </div>

        <p className="mt-3 text-xs text-cyan-400">
          {selectedRange
            ? `${selectedRange.min} – ${selectedRange.max} MHz`
            : t(
                'Rango seleccionado indeterminado',
                'Selected range unknown'
              )}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className={control}
          placeholder={t('Nombre del piloto', 'Pilot name')}
          value={shared ? shared.pilotName : pilot}
          readOnly={!!shared}
          maxLength={60}
          onChange={e => setPilot(e.target.value)}
        />

        <button
          type="button"
          disabled={
            disabled || !selected ||
            reservations.some(r => r.channel.id === selected.id)
          }
          onClick={reserve}
          className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-black disabled:opacity-40"
        >
          {t('Reservar', 'Reserve')}
        </button>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">
          {t('Reservas registradas', 'Registered reservations')}
          {' '}({reservations.length})
        </h3>

        {reservations.map(r => (
          <div
            key={r.channel.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 p-3"
          >
            <div>
              <p className="text-sm font-bold">{r.pilot}</p>
              <p className="text-xs text-slate-400">
                {r.channel.label} · {r.channel.centerMHz ?? 'Auto'}
                {' '}MHz · {r.power}
              </p>
            </div>

            <button
              type="button"
              disabled={disabled || (!!shared && !shared.host && r.ownerId !== shared.pilotId)}
              onClick={() =>
                shared ? void shared.release(r.channel.id) : setReservations(previous =>
                  previous.filter(
                    item => item.channel.id !== r.channel.id
                  )
                )
              }
              className="rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-400 disabled:opacity-40"
            >
              {t('Liberar', 'Release')}
            </button>
          </div>
        ))}
      </div>

      <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-300">
        {t(
          'Herramienta de planificación, no analizador RF. Las reservas no confirman que una frecuencia esté libre. Verifica el equipo, firmware, normativa local y condiciones reales antes de transmitir.',
          'Planning tool, not an RF analyzer. Reservations do not confirm that a frequency is clear. Verify equipment, firmware, local regulations and actual conditions before transmitting.'
        )}
      </p>
    </section>
  );
}
