
import { supabase } from './supabase';

export type AcademyResourceType =
  | 'configurator'
  | 'simulator';

export interface AcademyResource {
  id: string;
  slug: string;
  resource_type: AcademyResourceType;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  platform: string;
  badge: string;
  short_code: string;
  icon_type: string;
  show_technical: boolean;
  accent_color: string;
  external_url: string;
  cover_url: string | null;
  cover_path: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type AcademyResourceInput = Omit<
  AcademyResource,
  'id' | 'created_at' | 'updated_at' | 'cover_path'
>;

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !/\s/.test(value)
    );
  } catch {
    return false;
  }
}

const bundledConfiguratorCovers = new Set([
  'am32-configurator',
  'esc-configurator-bluejay-blheli-s',
  'inav-configurator',
  'expresslrs-web-flasher',
  'edgetx-buddy',
  'tbs-agent-web',
  'dji-assistant-2-consumer-drones-series',
  'walksnail-avatar-firmware',
  'hdzero-firmware-tools',
]);

export function getAcademyCoverSources(resource: Pick<AcademyResource, 'slug' | 'resource_type' | 'cover_url'>): string[] {
  const sources = resource.cover_url && isHttpsUrl(resource.cover_url) ? [resource.cover_url] : [];
  if (resource.resource_type === 'configurator' && bundledConfiguratorCovers.has(resource.slug)) {
    sources.push(`/academy/configurators/${resource.slug}.webp`);
  }
  return sources;
}

export function createAcademySlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function validateResource(
  input: AcademyResourceInput
): AcademyResourceInput {
  const resource = {
    ...input,
    title: input.title.trim(),
    short_code: input.short_code.trim(),
    slug: input.slug.trim(),
    external_url: input.external_url.trim(),
    cover_url: input.cover_url?.trim() || null,
  };

  if (resource.short_code.length > 40 || !['fc','radio','vtx','gps','esc','tool','sim','none'].includes(resource.icon_type)) {
    throw new Error('Metadatos visuales no válidos.');
  }

  if (!resource.title || resource.title.length > 150) {
    throw new Error('El nombre debe contener entre 1 y 150 caracteres.');
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(resource.slug)) {
    throw new Error('El identificador del recurso no es válido.');
  }

  if (!isHttpsUrl(resource.external_url)) {
    throw new Error('El enlace oficial debe ser una URL HTTPS válida.');
  }

  if (resource.cover_url && !isHttpsUrl(resource.cover_url)) {
    throw new Error('La portada debe utilizar una URL HTTPS válida.');
  }

  if (
    !Number.isInteger(resource.sort_order) ||
    resource.sort_order < 0 ||
    resource.sort_order > 2147483647
  ) {
    throw new Error('El orden debe ser un número entero válido.');
  }

  return resource;
}

export async function getAcademyResources(
  publishedOnly = true
): Promise<AcademyResource[]> {
  let query = supabase
    .from('academy_resources')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('title', { ascending: true });

  if (publishedOnly) {
    query = query.eq('is_published', true);
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data ?? []) as AcademyResource[];
}

export async function createAcademyResource(
  input: AcademyResourceInput
): Promise<AcademyResource> {
  const { data, error } = await supabase
    .from('academy_resources')
    .insert(validateResource(input))
    .select('*')
    .single();

  if (error) throw error;

  return data as AcademyResource;
}

export async function updateAcademyResource(
  id: string,
  input: AcademyResourceInput
): Promise<AcademyResource> {
  const { data, error } = await supabase
    .from('academy_resources')
    .update(validateResource(input))
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;

  return data as AcademyResource;
}

export async function deleteAcademyResource(
  id: string
): Promise<void> {
  const { error } = await supabase
    .from('academy_resources')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}
