export const ANALYTICS_ORIGIN = 'https://nebulafly.app';
export const CLIENT_ID_PATTERN = /^[1-9][0-9]{0,9}[.][1-9][0-9]{0,9}$/;

const PUBLIC_MODULES = [
  'freestyle', 'cinematic', 'spots', 'weather', 'community', 'regulations', 'workshop', 'tools',
];

export function isAnalyticsModule(value: string): boolean {
  return PUBLIC_MODULES.includes(value);
}
