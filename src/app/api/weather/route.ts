import { NextRequest, NextResponse } from 'next/server';

type Kp = {value:number; time:string; source:string; stale:boolean};
type MeteoSample = number | null;
type OpenMeteoForecast = {
  utc_offset_seconds: number;
  elevation?: number;
  timezone?: string;
  current: {time: string; temperature_2m: number; wind_speed_10m: number} & Record<string, unknown>;
  hourly: {time: string[]} & Partial<Record<'temperature_2m' | 'wind_speed_10m' | 'wind_speed_80m' | 'wind_speed_120m' | 'wind_gusts_10m' | 'precipitation_probability' | 'uv_index', MeteoSample[]>>;
  daily: {time: string[]; sunrise?: string[]; sunset?: string[]} & Partial<Record<'weather_code' | 'temperature_2m_min' | 'temperature_2m_max' | 'wind_speed_10m_max' | 'wind_gusts_10m_max' | 'precipitation_probability_max' | 'uv_index_max', MeteoSample[]>>;
};
type Meteo = {data:OpenMeteoForecast; source:string; retrievedAt:string; stale:boolean; comparison?: {status:string; windDelta?:number; tempDelta?:number}};
const weatherCache = new Map<string,Meteo>();
let kpCache: Kp | null = null;
let kpPending: Promise<Kp|null> | null = null;
let kpChecked = 0;
class WeatherFailure extends Error {
  constructor(readonly reason: 'upstream-http' | 'invalid-data' | 'stale-data' | 'forecast-unavailable', readonly status?: number) {
    super(reason);
  }
}

function weatherDiagnostic(error: unknown) {
  if (error instanceof WeatherFailure) return { reason: error.reason, status: error.status };
  if (error instanceof SyntaxError) return { reason: 'invalid-json' };
  if (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)) {
    return { reason: 'timeout' };
  }
  const cause = error instanceof Error ? error.cause : undefined;
  const code = cause && typeof cause === 'object' && 'code' in cause ? cause.code : undefined;
  const safeCode = typeof code === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(code) ? code : undefined;
  return {
    reason: error instanceof TypeError && safeCode ? 'network' : 'unexpected',
    code: safeCode,
  };
}

async function json(url:string, timeout=4500) {
  const res = await fetch(url,{signal:AbortSignal.timeout(timeout),cache:'no-store'});
  if (!res.ok) throw new WeatherFailure('upstream-http', res.status);
  return res.json();
}
function latestKp(rows:unknown[], source:string):Kp|null {
  const now=Date.now(); let best:Kp|null=null;
  for(const row of rows) {
    if(!Array.isArray(row) || !['number','string'].includes(typeof row[1]) || String(row[1]).trim()==='') continue;
    const value=Number(row[1]); const raw=String(row[0]).replace(' ','T');
    const t=Date.parse(/Z$|[+-]\d\d:\d\d$/.test(raw)?raw:raw+'Z');
    if(!Number.isFinite(value)||value<0||value>9||!Number.isFinite(t)||t>now+300000||now-t>24*3600000) continue;
    if(!best||t>Date.parse(best.time)) best={value,time:new Date(t).toISOString(),source,stale:now-t>6*3600000};
  }
  return best;
}
async function loadKp():Promise<Kp|null> {
  if(Date.now()-kpChecked<300000) return kpCache && Date.now()-Date.parse(kpCache.time)<=24*3600000 ? {...kpCache,stale:kpCache.stale||Date.now()-Date.parse(kpCache.time)>6*3600000}:null;
  if(kpPending) return kpPending;
  kpPending=(async()=>{
    const candidates:Kp[]=[];
    const probe = async (source: string, run: () => Promise<Kp | null>) => {
      try {
        const result = await run();
        if (result) candidates.push(result);
        else console.warn('[weather Kp]', source, { reason: 'invalid-data' });
      } catch (error) {
        console.warn('[weather Kp]', source, weatherDiagnostic(error));
      }
    };
    await Promise.all([
      probe('NOAA SWPC',async()=>{const rows=await json('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json');return Array.isArray(rows)?latestKp(rows,'NOAA SWPC'):null;}),
      probe('NOAA SWPC estimated',async()=>{const rows=await json('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json');return Array.isArray(rows)?latestKp(rows.map(r=>[r.time_tag,r.kp_index]),'NOAA SWPC estimated'):null;}),
      probe('GFZ Potsdam',async()=>{
        const end=new Date(),start=new Date(end.getTime()-48*3600000);
        const u=new URL('https://kp.gfz.de/app/json/');
        u.searchParams.set('start',start.toISOString().slice(0,19)+'Z');u.searchParams.set('end',end.toISOString().slice(0,19)+'Z');u.searchParams.set('index','Kp');u.searchParams.set('status','all');
        const d=await json(u.toString());return Array.isArray(d?.datetime)&&Array.isArray(d.Kp)?latestKp(d.datetime.map((t:string,i:number)=>[t,d.Kp[i]]),'GFZ Potsdam'):null;
      })
    ]);
    const result=candidates.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time))[0] || null;
    if(result && (!kpCache || Date.parse(result.time)>=Date.parse(kpCache.time))) kpCache=result;
    else if(kpCache) kpCache={...kpCache,stale:true};
    kpChecked=Date.now();
    return kpCache && Date.now()-Date.parse(kpCache.time)<=24*3600000 ? kpCache:null;
  })();
  try{return await kpPending;}finally{kpPending=null;}
}
const weatherPending = new Map<string,Promise<Meteo>>();
async function loadWeather(url:URL):Promise<Meteo> {
  const key=url.toString();const pending=weatherPending.get(key);if(pending)return pending;
  const task=loadWeatherUnshared(url);weatherPending.set(key,task);
  try{return await task;}finally{weatherPending.delete(key);}
}
async function loadWeatherUnshared(url:URL):Promise<Meteo> {
  const key=url.toString();const cached=weatherCache.get(key);
  if(cached&&Date.now()-Date.parse(cached.retrievedAt)<600000 && Math.abs(Date.now()-(Date.parse(cached.data.current.time+'Z')-Number(cached.data.utc_offset_seconds)*1000))<=2*3600000) return cached;
  const probe = async (model:string):Promise<Meteo|null> => {
    try {
      const u=new URL(key);if(model)u.searchParams.set('models',model);
      const data: OpenMeteoForecast = await json(u.toString(),6000);
      if(typeof data?.current?.time!=='string'||!Number.isFinite(data.current.temperature_2m)||!Number.isFinite(data.current.wind_speed_10m)||!Array.isArray(data.hourly?.time)||!Array.isArray(data.daily?.time)) throw new WeatherFailure('invalid-data');
      const stamp=Date.parse(data.current.time+'Z')-Number(data.utc_offset_seconds)*1000;
      if(!Number.isFinite(stamp)||Math.abs(Date.now()-stamp)>2*3600000) throw new WeatherFailure('stale-data');
      return {data,source:model?'Open-Meteo / GFS':'Open-Meteo / automático',retrievedAt:new Date().toISOString(),stale:false};
    } catch (error) {
      console.warn('[weather forecast]', model || 'automatic', weatherDiagnostic(error));
      return null;
    }
  };
  const [primary, secondary]=await Promise.all([probe(''),probe('gfs_seamless')]);
  const result=primary||secondary;
  if(result){
    result.comparison={status:primary?'unavailable':'fallback'};
    if(primary&&secondary&&primary.data.current.time===secondary.data.current.time&&primary.data.utc_offset_seconds===secondary.data.utc_offset_seconds){
      const windDelta=Math.abs(primary.data.current.wind_speed_10m-secondary.data.current.wind_speed_10m);
      const tempDelta=Math.abs(primary.data.current.temperature_2m-secondary.data.current.temperature_2m);
      result.comparison={status:windDelta>=3||tempDelta>=5?'disagreement':'consistent',windDelta,tempDelta};
    }
    if(weatherCache.size>=128) weatherCache.delete(weatherCache.keys().next().value!);
    weatherCache.set(key,result);return result;
  }
  if(cached&&Date.now()-Date.parse(cached.retrievedAt)<6*3600000)return {...cached,stale:true};
  throw new WeatherFailure('forecast-unavailable');
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  // 1. AUTOCOMPLETADO DE CIUDADES / SPOTS
  if (action === 'search') {
    const query = searchParams.get('q');
    if (!query || query.trim().length < 2 || query.length > 120) {
      return NextResponse.json({ results: [] });
    }
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=es&format=json`,
        { next: { revalidate: 600 }, signal: AbortSignal.timeout(8000) }
      );
      if (!geoRes.ok) throw new WeatherFailure('upstream-http', geoRes.status);
      const geoData: unknown = await geoRes.json();
      if (!geoData || typeof geoData !== 'object' || ('results' in geoData && !Array.isArray(geoData.results))) {
        throw new WeatherFailure('invalid-data');
      }
      const rows: unknown[] = 'results' in geoData && Array.isArray(geoData.results) ? geoData.results : [];
      const results = rows.map(item => {
        if (!item || typeof item !== 'object') throw new WeatherFailure('invalid-data');
        const { id, name, admin1, country, latitude, longitude, elevation } = item as Record<string, unknown>;
        if (typeof id !== 'number' || typeof name !== 'string'
          || typeof latitude !== 'number' || !Number.isFinite(latitude)
          || typeof longitude !== 'number' || !Number.isFinite(longitude)) {
          throw new WeatherFailure('invalid-data');
        }
        return {
          id, name, latitude, longitude,
          admin1: typeof admin1 === 'string' ? admin1 : '',
          country: typeof country === 'string' ? country : '',
          elevation: typeof elevation === 'number' && Number.isFinite(elevation) ? Math.round(elevation) : 0,
        };
      });
      return NextResponse.json({ results });
    } catch (error) {
      console.warn('[weather geocoding]', weatherDiagnostic(error));
      const status = error instanceof WeatherFailure || error instanceof SyntaxError ? 502 : 503;
      return NextResponse.json({ results: [], error: 'Geocodificación no disponible' }, { status });
    }
  }

  // 2. TELEMETRÍA PRE-VUELO COMPLETA
  const rawLat = searchParams.get('lat'), rawLon = searchParams.get('lon');
  const lat = Number(rawLat), lon = Number(rawLon);
  if (!rawLat?.trim() || !rawLon?.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) return NextResponse.json({error:'Coordenadas invalidas'}, {status:400});

  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lon));
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,dew_point_2m,visibility,is_day'
    );
    url.searchParams.set(
      'hourly',
      'temperature_2m,precipitation_probability,wind_speed_10m,wind_speed_80m,wind_speed_120m,wind_gusts_10m,uv_index'
    );
    url.searchParams.set(
      'daily',
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max'
    );
    url.searchParams.set('wind_speed_unit', 'ms');
    url.searchParams.set('timezone', 'auto');
    url.searchParams.set('forecast_days', '5');

    const [meteo, kp] = await Promise.all([loadWeather(url), loadKp()]);
    const { data, source, retrievedAt, stale } = meteo;
    const num = (v: unknown): number | null => typeof v === 'number' && Number.isFinite(v) ? v : null;
    const kpIndex = kp?.value ?? null, kpTime = kp?.time ?? null;
    const elevationM = num(data.elevation);
    const t = num(data.current.temperature_2m), p = num(data.current.surface_pressure), rh = num(data.current.relative_humidity_2m);
    let density: number | null = null, densityAltM: number | null = null, pressureAltM: number | null = null;
    if (p !== null && p>0 && p<=1100) pressureAltM = 44330.77*(1-Math.pow(p/1013.25,1/5.25588));
    if (t !== null && t>=-40 && t<=60 && p !== null && p>0 && p<=1100 && rh !== null && rh>=0 && rh<=100) {
      const vapor = rh/100*611.2*Math.exp(17.67*t/(t+243.5));
      if (vapor<p*100) {
        density=(p*100-vapor)/(287.05*(t+273.15))+vapor/(461.5*(t+273.15));
        const da=44330.77*(1-Math.pow(density/1.225,1/4.25588));
        if (da>=-1000 && da<=11000) densityAltM=Math.round(da);
      }
    }
    const densityAltFt = densityAltM===null ? null : Math.round(densityAltM/0.3048);

    // Horas restantes de hoy y días siguientes
    const currentHourIso = data.current?.time?.slice(0, 13);
    let startIndex = data.hourly?.time?.length || 0;
    if (currentHourIso && Array.isArray(data.hourly?.time)) {
      const found = data.hourly.time.findIndex((t: string) => t.startsWith(currentHourIso));
      if (found >= 0) startIndex = found;
    }

    const hourlyForecast = [];
    for (let i = startIndex; i < (data.hourly?.time?.length || 0); i++) {
      hourlyForecast.push({
        time: data.hourly?.time?.[i].slice(11, 16),
        dateTime: data.hourly?.time?.[i],
        temp: data.hourly?.temperature_2m?.[i],
        wind10m: data.hourly?.wind_speed_10m?.[i],
        wind80m: data.hourly?.wind_speed_80m?.[i],
        wind120m: data.hourly?.wind_speed_120m?.[i],
        gusts: data.hourly?.wind_gusts_10m?.[i],
        precipProb: data.hourly?.precipitation_probability?.[i],
        uv: data.hourly?.uv_index?.[i],
      });
    }

    const dailyForecast = (data.daily?.time || []).map((date: string, idx: number) => ({
      date,
      code: data.daily?.weather_code?.[idx],
      tempMin: data.daily?.temperature_2m_min?.[idx],
      tempMax: data.daily?.temperature_2m_max?.[idx],
      windMax: data.daily?.wind_speed_10m_max?.[idx],
      gustsMax: data.daily?.wind_gusts_10m_max?.[idx],
      precipProb: data.daily?.precipitation_probability_max?.[idx],
      sunrise: data.daily?.sunrise?.[idx],
      sunset: data.daily?.sunset?.[idx],
      uvMax: data.daily?.uv_index_max?.[idx],
    }));

    return NextResponse.json({
      elevationM,
      densityAltFt,
      densityAltM,
      kpIndex, kpTime, density, pressureAltM, timezone: data.timezone, requested: {lat, lon}, retrievedAt, weatherSource: source, weatherStale: stale, weatherComparison: meteo.comparison ?? null, kpSource: kp?.source ?? null, kpStale: kp?.stale ?? false,
      current: data.current,
      today: dailyForecast[0] || null,
      hourly: hourlyForecast,
      daily: dailyForecast,
    });
  } catch (error) {
    console.error('[weather route]', weatherDiagnostic(error));
    return NextResponse.json(
      { error: 'No se pudieron obtener datos meteorológicos. Intenta nuevamente.' },
      { status: 503 }
    );
  }
}
