import { useEffect, useRef } from 'react';
import type { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString } from 'geojson';
import type { GpsPoint } from '../tracking/gps';
import 'maplibre-gl/dist/maplibre-gl.css';

const STYLE_URL = import.meta.env.VITE_MAP_STYLE_URL as string | undefined;

function project(points: GpsPoint[], point: GpsPoint) {
  const xs = points.map(point => point.longitude), ys = points.map(point => point.latitude);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = Math.max(0.000001, maxX - minX), spanY = Math.max(0.000001, maxY - minY);
  return { x: 16 + (point.longitude - minX) / spanX * 268, y: 124 - (point.latitude - minY) / spanY * 96 };
}

function schematic(points: GpsPoint[]) {
  return points.map((point, index) => { const xy = project(points, point); return `${index ? 'L' : 'M'} ${xy.x} ${xy.y}`; }).join(' ');
}

export function RouteMap({ points, finished = false }: { points: GpsPoint[]; finished?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const route = useRef(points);
  const routeIsFinished = useRef(finished);

  useEffect(() => { route.current = points; routeIsFinished.current = finished; }, [points, finished]);
  useEffect(() => {
    if (!STYLE_URL || !container.current) return;
    let live = true;
    let instance: MapLibreMap | null = null;
    void import('maplibre-gl').then(({ Map, NavigationControl }) => {
      if (!live || !container.current) return;
      instance = new Map({ container: container.current, style: STYLE_URL, center: [0, 0], zoom: 14 });
      instance.addControl(new NavigationControl({ showCompass: false }), 'top-right');
      instance.on('load', () => { if (instance) updateRoute(instance, route.current, routeIsFinished.current); });
      map.current = instance;
    }).catch(() => undefined);
    return () => { live = false; instance?.remove(); map.current = null; };
  }, []);
  useEffect(() => { if (map.current?.isStyleLoaded()) updateRoute(map.current, points, finished); }, [points, finished]);
  const start = points[0] ? project(points, points[0]) : null;
  const end = points.at(-1) ? project(points, points.at(-1)!) : null;

  if (STYLE_URL) return <div ref={container} className="route-map" aria-label="Recorded GPS route map"/>;
  return <div className="route-map route-schematic" aria-label="Schematic of the recorded route">
    <svg viewBox="0 0 300 150" role="img" aria-label={points.length ? 'Recorded route schematic' : 'No route recorded'}>
      <defs><pattern id="route-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(255,255,255,.055)" strokeWidth="1"/></pattern></defs>
      <rect width="300" height="150" fill="url(#route-grid)"/>
      {points.length > 1 && <path d={schematic(points)} fill="none" stroke="#d8f36a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>}
      {start && <><circle cx={start.x} cy={start.y} r="5" fill="#fff"/>{end&&<circle cx={end.x} cy={end.y} r="5" fill={finished ? '#d8f36a' : '#a991f4'}/>}</>}
    </svg>
    <span className="map-provider-note">Route preview · map tiles not configured</span>
  </div>;
}

function updateRoute(map: MapLibreMap, points: GpsPoint[], finished: boolean) {
  const coordinates = points.map(point => [point.longitude, point.latitude] as [number, number]);
  const source = map.getSource('fitpet-route') as GeoJSONSource | undefined;
  const data: Feature<LineString> = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } };
  const markerFeatures: Feature[] = coordinates.map((coordinate, index) => ({
    type: 'Feature', properties: { kind: index === 0 ? 'start' : index === coordinates.length - 1 ? finished ? 'finish' : 'current' : 'route' },
    geometry: { type: 'Point', coordinates: coordinate },
  }));
  const markerData: FeatureCollection = { type: 'FeatureCollection', features: markerFeatures };
  if (!source) {
    map.addSource('fitpet-route', { type: 'geojson', data });
    map.addLayer({ id: 'fitpet-route-line', type: 'line', source: 'fitpet-route', paint: { 'line-color': '#d8f36a', 'line-width': 5, 'line-opacity': 0.95 } });
  } else source.setData(data);
  const markerSource = map.getSource('fitpet-route-markers') as GeoJSONSource | undefined;
  if (!markerSource) {
    map.addSource('fitpet-route-markers', { type: 'geojson', data: markerData });
    map.addLayer({ id: 'fitpet-route-points', type: 'circle', source: 'fitpet-route-markers', paint: { 'circle-radius': ['match', ['get', 'kind'], 'current', 7, 'finish', 7, 'start', 6, 0], 'circle-color': ['match', ['get', 'kind'], 'current', '#a991f4', 'finish', '#d8f36a', 'start', '#ffffff', '#d8f36a'], 'circle-stroke-color': '#171719', 'circle-stroke-width': 2 } });
  } else markerSource.setData(markerData);
  if (coordinates.length) {
    const longitudes = coordinates.map(point => point[0]), latitudes = coordinates.map(point => point[1]);
    map.fitBounds([[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]], { padding: 48, maxZoom: 16, duration: 250 });
  }
}
