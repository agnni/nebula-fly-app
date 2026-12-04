import { request as httpsRequest } from 'node:https';
import { ANALYTICS_ORIGIN, CLIENT_ID_PATTERN, isAnalyticsModule } from '../../lib/analytics';
import { analyticsConfig } from '../../lib/analyticsConfig';

export const maxDuration = 10;

const MAX_BODY_BYTES = 512;
const OFFICIAL_HOST = new URL(ANALYTICS_ORIGIN).host;
const EVENT_FIELDS = ['clientId', 'name', 'moduleName'];

export async function POST(request: Request) {
  const config = analyticsConfig();
  const { headers } = request;

  if (!config || headers.get('host') !== OFFICIAL_HOST ||
    headers.get('origin') !== ANALYTICS_ORIGIN || headers.get('sec-fetch-site') !== 'same-origin') {
    return new Response(null, { status: 404 });
  }

  if (headers.get('content-type') !== 'application/json' || !request.body) {
    return new Response(null, { status: 400 });
  }

  if (Number(headers.get('content-length')) > MAX_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }

  const reader = request.body.getReader();
  const body = new Uint8Array(MAX_BODY_BYTES);
  let size = 0;
  let input: unknown;

  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (size + chunk.value.length > MAX_BODY_BYTES) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      body.set(chunk.value, size);
      size += chunk.value.length;
    }
    input = JSON.parse(new TextDecoder().decode(body.subarray(0, size)));
  } catch {
    return new Response(null, { status: 400 });
  } finally {
    reader.releaseLock();
  }

  if (!input || typeof input !== 'object' || Array.isArray(input) ||
    Object.keys(input).some(key => !EVENT_FIELDS.includes(key))) {
    return new Response(null, { status: 400 });
  }

  const { clientId, name, moduleName } = input as Record<string, unknown>;
  if (typeof clientId !== 'string' || !CLIENT_ID_PATTERN.test(clientId) ||
    !(name === 'page_view' && moduleName === undefined ||
      name === 'module_open' && typeof moduleName === 'string' && isAnalyticsModule(moduleName))) {
    return new Response(null, { status: 400 });
  }

  const endpoint = new URL('https://www.google-analytics.com/mp/collect');
  endpoint.searchParams.set('measurement_id', config.id);
  endpoint.searchParams.set('api_secret', config.secret);

  const payload = JSON.stringify({
    client_id: clientId,
    consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
    events: [{
      name,
      params: {
        page_location: `${ANALYTICS_ORIGIN}/`,
        page_title: 'Nebula Fly',
        ...(name === 'module_open' ? { module_name: moduleName } : {}),
      },
    }],
  });

  // Keep the credential-bearing URL out of Next.js fetch traces.
  const accepted = await new Promise<boolean>(resolve => {
    const outbound = httpsRequest(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
      signal: AbortSignal.timeout(4000),
    }, response => {
      response.resume();
      resolve((response.statusCode ?? 0) >= 200 && (response.statusCode ?? 0) < 300);
    });
    outbound.on('error', () => resolve(false));
    outbound.end(payload);
  }).catch(() => false);

  return new Response(null, { status: accepted ? 204 : 502 });
}
