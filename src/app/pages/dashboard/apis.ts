// ========= Clima: Open-MEteo (gratis, sin clave) =========
export interface Ciudad {
  nombre: string;
  lat: number;
  lon: number;
}

export const HERMOSILLO: Ciudad = { nombre: 'Hermosillo', lat: 29.0729, lon: -110.9559 };

export const CIUDADES :Ciudad[] = [
  HERMOSILLO, 
  { nombre: 'Ciudad de México', lat: 19.4326, lon: -99.1332 },
  { nombre: 'Guadalajara', lat: 20.6597, lon: -103.3496},
  { nombre: 'Monterrey', lat:25.6866, lon: -100.3161},
];
export function urlClima(c: Ciudad): string {
  return(
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${c.lat}&longitude=${c.lon}` +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m' +
    '&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto'
  );
}

// Solo los campos que usamos de la respuesta
export interface RespuestaClima {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily: {
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
}

// Los códigos de clima de la Organización Meteorológica Mundial (WMO)
export function descripcionClima(codigo: number): string {
  if (codigo === 0) return 'Despejado';
  if (codigo <= 2) return 'Parcialmente nublado';
  if (codigo === 3) return 'Nublado';
  if (codigo <= 48) return 'Niebla';
  if (codigo <= 57) return 'Llovizna';
  if (codigo <= 67) return 'Lluvia';
  if (codigo <= 77) return 'Nieve';
  if (codigo <= 82) return 'Chubascos';
  if (codigo <= 86) return 'Nevadas';
  return 'Tormenta';
}

// ============= Tipo de Cambio: Frankfurter (gratis, sin clave) ========
export const URL_CAMBIO = 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=MXN,EUR';
export interface RespuestaCambio {
  base: string;
  date: string;
  rates: { MXN: number; EUR: number };
}