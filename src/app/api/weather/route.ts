import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  // 1. AUTOCOMPLETADO DE CIUDADES / SPOTS
  if (action === 'search') {
    const query = searchParams.get('q');
    if (!query || query.trim().length < 2) {
      return NextResponse.json({ results: [] });
    }
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=es&format=json`,
        { cache: 'no-store' }
      );
      if (!geoRes.ok) return NextResponse.json({ results: [] });
      const geoData = await geoRes.json();
      const results = (geoData.results || []).map((item: any) => ({
        id: item.id,
        name: item.name,
        admin1: item.admin1 || '',
        country: item.country || '',
        latitude: item.latitude,
        longitude: item.longitude,
        elevation: Math.round(item.elevation || 0),
      }));
      return NextResponse.json({ results });
    } catch {
      return NextResponse.json({ results: [] });
    }
  }

  // 2. TELEMETRÍA PRE-VUELO COMPLETA
  const lat = parseFloat(searchParams.get('lat') || '19.2671');
  const lon = parseFloat(searchParams.get('lon') || '-99.4544');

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

    const weatherRes = await fetch(url.toString(), { cache: 'no-store' });
    if (!weatherRes.ok) {
      const errText = await weatherRes.text();
      throw new Error(`Open-Meteo ${weatherRes.status}: ${errText}`);
    }

    const data = await weatherRes.json();

    // Índice Kp Solar opcional (con timeout corto de 2s para nunca bloquear el clima)
    let kpIndex = 2.0;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const kpRes = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timeout);
      if (kpRes.ok) {
        const kpData = await kpRes.json();
        if (Array.isArray(kpData) && kpData.length > 1) {
          kpIndex = parseFloat(kpData[kpData.length - 1][1]) || 2.0;
        }
      }
    } catch {
      kpIndex = 2.0;
    }

    // Cálculo de Altitud de Densidad (Density Altitude)
    const elevationM = Math.round(data.elevation || 0);
    const tempC = data.current?.temperature_2m ?? 15;
    const pressureHpa = data.current?.surface_pressure ?? 1013.25;
    const isaTempC = 15 - 0.0065 * elevationM;
    const pressureAltFt = elevationM * 3.28084 + (1013.25 - pressureHpa) * 30;
    const densityAltFt = Math.round(pressureAltFt + 120 * (tempC - isaTempC));
    const densityAltM = Math.round(densityAltFt * 0.3048);

    // Próximas 12 horas
    const currentHourIso = data.current?.time?.slice(0, 13);
    let startIndex = 0;
    if (currentHourIso && Array.isArray(data.hourly?.time)) {
      const found = data.hourly.time.findIndex((t: string) => t.startsWith(currentHourIso));
      if (found >= 0) startIndex = found;
    }

    const hourlyForecast = [];
    for (let i = startIndex; i < Math.min(startIndex + 12, data.hourly?.time?.length || 0); i++) {
      hourlyForecast.push({
        time: data.hourly.time[i].slice(11, 16),
        temp: data.hourly.temperature_2m[i],
        wind10m: data.hourly.wind_speed_10m[i],
        wind80m: data.hourly.wind_speed_80m[i],
        wind120m: data.hourly.wind_speed_120m[i],
        gusts: data.hourly.wind_gusts_10m[i],
        precipProb: data.hourly.precipitation_probability[i],
        uv: data.hourly.uv_index[i],
      });
    }

    const dailyForecast = (data.daily?.time || []).map((date: string, idx: number) => ({
      date,
      code: data.daily.weather_code[idx],
      tempMin: data.daily.temperature_2m_min[idx],
      tempMax: data.daily.temperature_2m_max[idx],
      windMax: data.daily.wind_speed_10m_max[idx],
      gustsMax: data.daily.wind_gusts_10m_max[idx],
      precipProb: data.daily.precipitation_probability_max[idx],
      sunrise: data.daily.sunrise[idx],
      sunset: data.daily.sunset[idx],
      uvMax: data.daily.uv_index_max[idx],
    }));

    return NextResponse.json({
      elevationM,
      densityAltFt,
      densityAltM,
      kpIndex,
      current: data.current,
      today: dailyForecast[0] || null,
      hourly: hourlyForecast,
      daily: dailyForecast,
    });
  } catch (error: any) {
    console.error('Weather API Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Error al obtener datos meteorológicos' },
      { status: 500 }
    );
  }
}