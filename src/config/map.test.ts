import { describe, expect, it } from 'vitest';
import { DEFAULT_MAP_PROVIDER, DEFAULT_MAP_STYLE_URL, resolveMapProvider, resolveMapStyleUrl } from './map';

describe('OpenFreeMap configuration', () => {
  it('uses the free Liberty style by default', () => {
    expect(resolveMapStyleUrl(undefined)).toBe('https://tiles.openfreemap.org/styles/liberty');
  });

  it('allows a compatible style URL override', () => {
    expect(resolveMapStyleUrl(' https://maps.example/style.json ')).toBe('https://maps.example/style.json');
    expect(resolveMapStyleUrl(' ')).toBe(DEFAULT_MAP_STYLE_URL);
  });

  it('lets another provider supply its style and attribution', () => {
    expect(resolveMapProvider({ styleUrl: 'https://maps.example/style.json', providerName: 'Example Maps', providerUrl: 'https://maps.example', dataAttribution: 'Example data' })).toMatchObject({
      styleUrl: 'https://maps.example/style.json', providerName: 'Example Maps', providerUrl: 'https://maps.example/', dataAttribution: 'Example data',
    });
  });

  it('keeps valid default credits when a non-web attribution link is supplied', () => {
    expect(resolveMapProvider({ providerUrl: 'javascript:alert(1)', dataAttributionUrl: 'data:text/html,unsafe' })).toMatchObject({
      providerUrl: DEFAULT_MAP_PROVIDER.url, dataAttributionUrl: DEFAULT_MAP_PROVIDER.dataAttributionUrl,
    });
  });
});
