export const DEFAULT_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const DEFAULT_MAP_PROVIDER = {
  name: 'OpenFreeMap',
  url: 'https://openfreemap.org/',
  dataAttribution: '© OpenMapTiles · © OpenStreetMap contributors',
  dataAttributionUrl: 'https://www.openstreetmap.org/copyright',
} as const;

export function resolveMapStyleUrl(configured: string | undefined): string {
  const value = configured?.trim();
  return value || DEFAULT_MAP_STYLE_URL;
}

function safeLink(value: string | undefined, fallback: string) {
  const candidate = value?.trim();
  if (!candidate) return fallback;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : fallback;
  } catch { return fallback; }
}

export function resolveMapProvider(config: {
  styleUrl?: string;
  providerName?: string;
  providerUrl?: string;
  dataAttribution?: string;
  dataAttributionUrl?: string;
} = {}) {
  return {
    styleUrl: resolveMapStyleUrl(config.styleUrl),
    providerName: config.providerName?.trim() || DEFAULT_MAP_PROVIDER.name,
    providerUrl: safeLink(config.providerUrl, DEFAULT_MAP_PROVIDER.url),
    dataAttribution: config.dataAttribution?.trim() || DEFAULT_MAP_PROVIDER.dataAttribution,
    dataAttributionUrl: safeLink(config.dataAttributionUrl, DEFAULT_MAP_PROVIDER.dataAttributionUrl),
  };
}

