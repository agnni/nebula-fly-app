import 'server-only';

export function analyticsConfig() {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const secret = process.env.GA_MEASUREMENT_PROTOCOL_SECRET;

  if (process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV !== 'production' ||
    !id || !/^G-[A-Z0-9]{4,20}$/.test(id) || !secret) return null;

  return { id, secret };
}
