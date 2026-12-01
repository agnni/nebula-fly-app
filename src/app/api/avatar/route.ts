import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_HOSTS = [
  'drive.google.com',
  'lh3.googleusercontent.com',
  'doc-00-00-docs.googleusercontent.com',
  'res.cloudinary.com',
  'i.imgur.com',
  'imgur.com',
  'cdn.discordapp.com',
  'media.discordapp.net',
  'avatars.githubusercontent.com',
];

function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;

    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_HOSTS.includes(host)) return true;

    // Permitir subdominios de googleusercontent.com (thumbnails de Drive) y supabase.co
    if (host.endsWith('.googleusercontent.com') || host.endsWith('.supabase.co')) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl || !isAllowedImageUrl(imageUrl)) {
    return new NextResponse('Dominio de imagen no permitido', { status: 403 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(imageUrl, {
      headers: { 'User-Agent': 'NebulaFly-AvatarProxy/1.0' },
      signal: controller.signal,
      cache: 'force-cache',
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return new NextResponse('No se pudo obtener la imagen', { status: 502 });
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      return new NextResponse('El recurso no es una imagen válida', { status: 415 });
    }

    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength > 5 * 1024 * 1024) {
      return new NextResponse('Imagen demasiado pesada (máx 5MB)', { status: 413 });
    }

    return new NextResponse(arrayBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    clearTimeout(timeout);
    return new NextResponse('Tiempo de espera agotado o error de red', { status: 504 });
  }
}