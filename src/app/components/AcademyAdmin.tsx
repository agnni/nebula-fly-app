
'use client';

import Image from 'next/image';
import { useLanguage } from './LanguageProvider';
import { Cpu, Radio, Eye, Navigation, Zap, Wrench, Gamepad2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  getAcademyResources,
  createAcademyResource,
  updateAcademyResource,
  deleteAcademyResource,
  createAcademySlug,
  getAcademyCoverSources,
} from '../lib/academy';

import type {
  AcademyResource,
  AcademyResourceInput,
  AcademyResourceType,
} from '../lib/academy';

const EMPTY_RESOURCE: AcademyResourceInput = {
  slug: '',
  resource_type: 'configurator',
  title: '',
  subtitle: '',
  description: '',
  category: '',
  platform: '',
  badge: '',
  short_code: '',
  icon_type: 'fc',
  show_technical: true,
  accent_color: 'emerald',
  external_url: '',
  cover_url: null,
  sort_order: 10,
  is_published: false,
};

const inputClass =
  'w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-[#00FF88]/60';

const buttonClass =
  'rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-40';

function errorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error
  ) {
    return String(error.message);
  }

  return 'No se pudo completar la operación.';
}

export default function AcademyAdmin() {
  const { translateUi, formatUi } = useLanguage();
  const [resources, setResources] =
    useState<AcademyResource[]>([]);

  const [filter, setFilter] =
    useState<'all' | AcademyResourceType>('all');

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] =
    useState<AcademyResourceInput>({ ...EMPTY_RESOURCE });

  const [previewError, setPreviewError] = useState(false);
  const [previewCover] = getAcademyCoverSources(form);

  async function reload() {
    setLoading(true);
    setError('');

    try {
      setResources(await getAcademyResources(false));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    getAcademyResources(false).then(rows => {
      if (active) setResources(rows);
    }).catch(err => {
      if (active) setError(errorMessage(err));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function change<K extends keyof AcademyResourceInput>(
    key: K,
    value: AcademyResourceInput[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_RESOURCE,
      resource_type:
        filter === 'simulator' ? 'simulator' : 'configurator',
      sort_order:
        Math.max(0, ...resources.map((r) => r.sort_order)) + 10,
    });
    setError('');
    setNotice('');
    setPreviewError(false);
    setEditorOpen(true);
  }

  function openEdit(resource: AcademyResource) {
    setEditingId(resource.id);

    setForm({
      slug: resource.slug,
      resource_type: resource.resource_type,
      title: resource.title,
      subtitle: resource.subtitle ?? '',
      description: resource.description ?? '',
      category: resource.category ?? '',
      platform: resource.platform ?? '',
      badge: resource.badge ?? '',
      short_code: resource.short_code ?? '',
      icon_type: resource.icon_type ?? 'fc',
      show_technical: resource.show_technical ?? true,
      accent_color: resource.accent_color ?? 'emerald',
      external_url: resource.external_url,
      cover_url: resource.cover_url,
      sort_order: resource.sort_order,
      is_published: resource.is_published,
    });

    setError('');
    setNotice('');
    setPreviewError(false);
    setEditorOpen(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      const payload = {
        ...form,
        slug: form.slug || createAcademySlug(form.title),
      };

      if (editingId) {
        await updateAcademyResource(editingId, payload);
      } else {
        await createAcademyResource(payload);
      }

      setEditorOpen(false);
      setNotice(translateUi("Recurso guardado correctamente."));
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove(resource: AcademyResource) {
    if (saving) return;

    const confirmed = window.confirm(
      formatUi('¿Eliminar definitivamente "{0}"?', resource.title)
    );

    if (!confirmed) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await deleteAcademyResource(resource.id);
      setNotice(translateUi("Recurso eliminado correctamente."));
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const visibleResources = resources.filter((resource) => {
    const matchesType =
      filter === 'all' || resource.resource_type === filter;

    const text = [
      resource.title,
      resource.category,
      resource.platform,
    ].join(' ').toLowerCase();

    return matchesType && text.includes(search.toLowerCase().trim());
  }).map(resource => ({ resource, cover: getAcademyCoverSources(resource)[0] }));

  const configurators = resources.filter(
    (r) => r.resource_type === 'configurator'
  ).length;

  const simulators = resources.filter(
    (r) => r.resource_type === 'simulator'
  ).length;

  const published = resources.filter(
    (r) => r.is_published
  ).length;

  return (
    <section className="space-y-6 text-white">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#00FF88]">
            Nebula Admin V2
          </p>
          <h2 className="mt-2 text-2xl font-bold">
            {translateUi("Academia")}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {translateUi("Gestiona configuradores y simuladores FPV.")}</p>
        </div>

        <button
          type="button"
          onClick={openNew}
          disabled={saving || loading || editorOpen}
          className="rounded-xl bg-[#00FF88] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#33ffaa] disabled:opacity-40"
        >
          {translateUi("+ Nuevo recurso")}</button>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Recursos', resources.length],
          ['Configuradores', configurators],
          ['Simuladores', simulators],
          ['Publicados', published],
        ].map(([label, value]) => (
          <div
            key={translateUi(String(label))}
            className="rounded-2xl border border-white/10 bg-[#091124] p-4"
          >
            <p className="text-xs text-slate-400">{translateUi(String(label))}</p>
            <p className="mt-2 text-2xl font-bold text-[#00FF88]">
              {value}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {translateUi(error)}
        </div>
      )}

      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {translateUi(notice)}
        </div>
      )}

      {editorOpen && (
        <form
          onSubmit={save}
          className="space-y-5 rounded-2xl border border-[#00FF88]/20 bg-[#091124] p-5"
        >
          <h3 className="text-lg font-bold">
            {editingId ? translateUi("Editar recurso") : translateUi("Nuevo recurso")}
          </h3>

          <fieldset disabled={saving} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm">
                <span>{translateUi("Tipo de recurso")}</span>
                <select
                  className={inputClass}
                  value={form.resource_type}
                  onChange={(e) =>
                    change('resource_type', e.target.value as AcademyResourceType)
                  }
                >
                  <option value="configurator">{translateUi("Configurador")}</option>
                  <option value="simulator">{translateUi("Simulador")}</option>
                </select>
              </label>

              <label className="space-y-2 text-sm">
                <span>{translateUi("Nombre")}</span>
                <input
                  required
                  maxLength={150}
                  className={inputClass}
                  value={form.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setForm((previous) => ({
                      ...previous,
                      title,
                      slug: editingId
                        ? previous.slug
                        : createAcademySlug(title),
                    }));
                  }}
                />
              </label>

              {([
                ['slug', 'Identificador'],
                ['subtitle', 'Subtítulo'],
                ['category', 'Categoría'],
                ['platform', 'Plataforma'],
                ['badge', 'Etiqueta'],
              ] as const).map(([key, label]) => (
                <label key={key} className="space-y-2 text-sm">
                  <span>{translateUi(String(label))}</span>
                  <input
                    className={inputClass}
                    value={form[key]}
                    readOnly={key === 'slug' && !!editingId}
                    onChange={(e) => change(key, e.target.value)}
                  />
                </label>
              ))}
              <label className="space-y-2 text-sm"><span>{translateUi("Color de acento")}</span>
                <select className={inputClass} value={form.accent_color} onChange={e => change('accent_color', e.target.value)}>
                  {Array.from(new Set([form.accent_color, 'emerald', 'amber', 'red', 'cyan', 'violet', 'rose', 'sky', 'indigo', 'yellow'])).map(color => <option key={color} value={color}>{color}</option>)}
                </select>
              </label>
            </div>

            {form.resource_type === 'configurator' && <div className="space-y-4 rounded-xl border border-[#00FF88]/20 bg-[#091124] p-4">
              <h4 className="font-bold text-white">{translateUi("Personalización visual")}</h4>
              <label className="block space-y-2 text-sm"><span>{translateUi("Distintivo técnico")}</span><input className={inputClass} maxLength={40} value={form.short_code} onChange={e => change('short_code', e.target.value)} placeholder="BF 4.5+" /></label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {([{id:'fc',label:'Firmware',Icon:Cpu},{id:'radio',label:'Radio',Icon:Radio},{id:'vtx',label:'Video',Icon:Eye},{id:'gps',label:'GPS',Icon:Navigation},{id:'esc',label:'ESC',Icon:Zap},{id:'tool',label:'Herramienta',Icon:Wrench},{id:'sim',label:'Simulador',Icon:Gamepad2},{id:'none',label:'Sin icono',Icon:null}]).map(({id,label,Icon}) => <button key={id} type="button" aria-pressed={form.icon_type === id} onClick={() => change('icon_type',id)} className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-xs ${form.icon_type === id ? 'border-[#00FF88] bg-[#00FF88]/10 text-[#00FF88]' : 'border-white/10 text-slate-300'}`}>{Icon && <Icon className="h-5 w-5" />}{translateUi(String(label))}</button>)}
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#00FF88]" checked={form.show_technical} onChange={e => change('show_technical',e.target.checked)} />{translateUi("Mostrar distintivo técnico sobre la portada")}</label>
              {form.show_technical && <div className="rounded-xl bg-black/30 p-3 font-mono text-sm font-bold text-white">{translateUi("Vista previa: ")}{form.short_code || translateUi("(sin texto)")}</div>}
            </div>}

            <label className="block space-y-2 text-sm">
              <span>{translateUi("Descripción")}</span>
              <textarea
                rows={4}
                className={inputClass}
                value={form.description}
                onChange={(e) =>
                  change('description', e.target.value)
                }
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span>{translateUi("Enlace oficial")}</span>
              <input
                required
                type="url"
                className={inputClass}
                placeholder="https://..."
                value={form.external_url}
                onChange={(e) =>
                  change('external_url', e.target.value)
                }
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span>{translateUi("URL de portada — Cloudinary")}</span>
              <input
                type="url"
                className={inputClass}
                placeholder="https://res.cloudinary.com/..."
                value={form.cover_url ?? ''}
                onChange={(e) => {
                  setPreviewError(false);
                  change('cover_url', e.target.value || null);
                }}
              />
              <span className="block text-xs text-slate-400">
                {translateUi("Usa una URL HTTPS directa para personalizar la portada. Al limpiarla se mostrará la portada predeterminada, si existe.")}</span>
            </label>

            <div className="relative flex aspect-video max-w-md items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black/40">
              {previewCover &&
              !previewError ? (
                <Image
                  width={448} height={252} unoptimized loading="eager"
                  src={previewCover}
                  alt={translateUi("Vista previa de portada")}
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <p className="text-sm text-slate-500">
                  {previewError
                    ? translateUi("No se pudo cargar la imagen")
                    : translateUi("Sin portada personalizada")}
                </p>
              )}
            </div>

            <div className="grid items-center gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm">
                <span>{translateUi("Orden de aparición")}</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  className={inputClass}
                  value={form.sort_order}
                  onChange={(e) =>
                    change('sort_order', e.target.valueAsNumber)
                  }
                />
              </label>

              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    change('is_published', e.target.checked)
                  }
                  className="h-5 w-5 accent-[#00FF88]"
                />
                {translateUi("Publicar en Academia")}</label>
            </div>
          </fieldset>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setEditorOpen(false);
                setError('');
              }}
              className={buttonClass}
            >
              {translateUi("Cancelar")}</button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#00FF88] px-5 py-2 text-sm font-bold text-black disabled:opacity-40"
            >
              {saving ? translateUi("Guardando...") : translateUi("Guardar recurso")}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {([
          ['all', 'Todos'],
          ['configurator', 'Configuradores'],
          ['simulator', 'Simuladores'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`${buttonClass} ${
              filter === value
                ? 'border-[#00FF88]/40 bg-[#00FF88]/10 text-[#33ffaa]'
                : 'text-slate-400'
            }`}
          >
            {translateUi(String(label))}
          </button>
        ))}

        <button
          type="button"
          onClick={() => void reload()}
          disabled={loading || saving || editorOpen}
          className={buttonClass}
        >
          {translateUi("Actualizar")}</button>
      </div>

      <input
        className={inputClass}
        placeholder={translateUi("Buscar recurso...")}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <p className="py-8 text-center text-slate-400">
          {translateUi("Cargando recursos...")}</p>
      ) : visibleResources.length === 0 ? (
        <p className="py-8 text-center text-slate-400">
          {translateUi("No hay recursos disponibles.")}</p>
      ) : (
        <div className="space-y-3">
          {visibleResources.map(({ resource, cover }) => (
            <article
              key={resource.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] rounded-2xl border border-white/10 bg-[#091124] p-4"
            >
              <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/40">
                <span className="absolute text-xs text-slate-500">FPV</span>
                {cover ? (
                  <Image
                    width={96} height={64} unoptimized
                    key={cover}
                    src={cover}
                    alt=""
                    loading="lazy"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    referrerPolicy="no-referrer"
                    className="relative h-full w-full object-cover"
                  />
                ) : (
                  null
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="font-bold">{resource.title}</h4>
                <p className="mt-1 text-xs text-slate-400">
                  {resource.resource_type === 'configurator'
                    ? translateUi("Configurador")
                    : translateUi("Simulador")}
                  {' · '}
                  {resource.category}
                  {translateUi(" · Orden: ")}
                  {resource.sort_order}
                </p>

                <span className={`mt-2 inline-block text-xs ${
                  resource.is_published
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}>
                  {resource.is_published ? translateUi("Publicado") : translateUi("Oculto")}
                </span>
              </div>

              <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
                <button
                  type="button"
                  disabled={saving || editorOpen}
                  onClick={() => openEdit(resource)}
                  className={buttonClass}
                >
                  {translateUi("Editar")}</button>

                <button
                  type="button"
                  disabled={saving || editorOpen}
                  onClick={() => void remove(resource)}
                  className={`${buttonClass} text-red-400`}
                >
                  {translateUi("Eliminar")}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
