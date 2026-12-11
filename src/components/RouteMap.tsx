import { useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import type { Feature, FeatureCollection, Geometry, LineString, Point, Polygon } from 'geojson';
import type { GpsPoint } from '../tracking/gps';
import { accuracyCircleCoordinates } from '../tracking/gps';
import { resolveMapProvider } from '../config/map';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../map.css';

const MAP_PROVIDER = resolveMapProvider({
  styleUrl: import.meta.env.VITE_MAP_STYLE_URL,
  providerName: import.meta.env.VITE_MAP_PROVIDER_NAME,
  providerUrl: import.meta.env.VITE_MAP_PROVIDER_URL,
  dataAttribution: import.meta.env.VITE_MAP_DATA_ATTRIBUTION,
  dataAttributionUrl: import.meta.env.VITE_MAP_DATA_ATTRIBUTION_URL,
});
const fittedRouteKeys = new WeakMap<MapLibreMap, string>();

type Props = {
  points: GpsPoint[];
  finished?: boolean;
  currentLocation?: GpsPoint | null;
  followLocation?: boolean;
  onUserPan?: () => void;
};

export function RouteMap({ points, finished = false, currentLocation, followLocation = true, onUserPan }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const route = useRef(points);
  const routeIsFinished = useRef(finished);
  const location = useRef(currentLocation);
  const follow = useRef(followLocation);
  const panHandler = useRef(onUserPan);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    route.current = points;
    routeIsFinished.current = finished;
    location.current = currentLocation;
    follow.current = followLocation;
    panHandler.current = onUserPan;
    if (map.current?.isStyleLoaded()) updateMap(map.current, route.current, routeIsFinished.current, location.current, follow.current);
  }, [points, finished, currentLocation, followLocation, onUserPan]);

  useEffect(() => {
    if (!container.current) return;
    let live = true;
    let loaded = false;
    let instance: MapLibreMap | null = null;
    setReady(false);
    setError('');
    void import('maplibre-gl').then(({ Map, NavigationControl }) => {
      if (!live || !container.current) return;
      instance = new Map({
        container: container.current,
        style: MAP_PROVIDER.styleUrl,
        center: location.current ? [location.current.longitude, location.current.latitude] : [0, 0],
        zoom: location.current ? 15 : 2,
        attributionControl: false,
        maxZoom: 20,
        minZoom: 2,
      });
      instance.addControl(new NavigationControl({ showCompass: false }), 'top-right');
      instance.on('load', () => {
        if (!live || !instance) return;
        loaded = true;
        setReady(true);
        updateMap(instance, route.current, routeIsFinished.current, location.current, follow.current);
      });
      instance.on('error', event => {
        if (!live || !event.error) return;
        const message = loaded
          ? 'Some OpenFreeMap tiles could not be loaded. Check your connection; the recorded route is still available.'
          : 'The OpenFreeMap street map could not be loaded. Check your connection and retry.';
        setError(message);
      });
      instance.on('dragstart', event => {
        if (event.originalEvent) panHandler.current?.();
      });
      map.current = instance;
    }).catch(() => {
      if (live) setError('MapLibre could not start. Reload the map to try again.');
    });
    return () => {
      live = false;
      instance?.remove();
      map.current = null;
    };
  }, [attempt]);

  const attribution = <div className="map-attribution">
    <a href={MAP_PROVIDER.providerUrl} target="_blank" rel="noreferrer">{MAP_PROVIDER.providerName}</a>
    {' · '}
    <a href={MAP_PROVIDER.dataAttributionUrl} target="_blank" rel="noreferrer">{MAP_PROVIDER.dataAttribution}</a>
  </div>;

  return <div className="route-map-shell">
    <div ref={container} className="route-map" role="application" aria-label="Interactive OpenStreetMap route map" />
    {!ready && !error && <div className="map-load-state" role="status">Loading OpenStreetMap…</div>}
    {error && <div className={ready ? 'map-error-state' : 'map-load-state'} role="alert">{error}<button type="button" onClick={() => setAttempt(value => value + 1)}>Retry map</button></div>}
    {attribution}
  </div>;
}

function updateMap(map: MapLibreMap, points: GpsPoint[], finished: boolean, currentLocation: GpsPoint | null | undefined, followLocation: boolean) {
  if (!map.isStyleLoaded()) return;
  const coordinates = points.map(point => [point.longitude, point.latitude] as [number, number]);
  const line: Feature<LineString> = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } };
  const routeMarkers: Feature<Point>[] = coordinates.map((coordinate, index) => ({
    type: 'Feature',
    properties: { kind: index === 0 ? 'start' : index === coordinates.length - 1 ? finished ? 'finish' : 'current' : 'route' },
    geometry: { type: 'Point', coordinates: coordinate },
  }));
  const routeSource = map.getSource('fitpet-route') as GeoJSONSource | undefined;
  if (!routeSource) {
    map.addSource('fitpet-route', { type: 'geojson', data: line });
    map.addLayer({ id: 'fitpet-route-line', type: 'line', source: 'fitpet-route', paint: { 'line-color': '#a8c957', 'line-width': 5, 'line-opacity': 0.95 } });
  } else routeSource.setData(line);

  const markerData: FeatureCollection<Point> = { type: 'FeatureCollection', features: routeMarkers };
  const markerSource = map.getSource('fitpet-route-markers') as GeoJSONSource | undefined;
  if (!markerSource) {
    map.addSource('fitpet-route-markers', { type: 'geojson', data: markerData });
    map.addLayer({
      id: 'fitpet-route-points', type: 'circle', source: 'fitpet-route-markers',
      paint: { 'circle-radius': ['match', ['get', 'kind'], 'current', 7, 'finish', 7, 'start', 6, 0], 'circle-color': ['match', ['get', 'kind'], 'current', '#a991f4', 'finish', '#a8c957', 'start', '#fff', '#a8c957'], 'circle-stroke-color': '#171719', 'circle-stroke-width': 2 },
    });
  } else markerSource.setData(markerData);

  const locationFeatures: Feature<Polygon | Point>[] = currentLocation ? [
    { type: 'Feature', properties: { kind: 'accuracy' }, geometry: { type: 'Polygon', coordinates: [accuracyCircleCoordinates(currentLocation)] } },
    { type: 'Feature', properties: { kind: 'user' }, geometry: { type: 'Point', coordinates: [currentLocation.longitude, currentLocation.latitude] } },
  ] : [];
  const locationData: FeatureCollection<Geometry> = { type: 'FeatureCollection', features: locationFeatures };
  const locationSource = map.getSource('fitpet-user-location') as GeoJSONSource | undefined;
  if (!locationSource) {
    map.addSource('fitpet-user-location', { type: 'geojson', data: locationData });
    map.addLayer({ id: 'fitpet-location-accuracy-fill', type: 'fill', source: 'fitpet-user-location', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#a991f4', 'fill-opacity': 0.16 } });
    map.addLayer({ id: 'fitpet-location-accuracy-line', type: 'line', source: 'fitpet-user-location', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': '#a991f4', 'line-opacity': 0.55, 'line-width': 1.25 } });
    map.addLayer({ id: 'fitpet-location-dot', type: 'circle', source: 'fitpet-user-location', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 8, 'circle-color': '#a991f4', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } });
  } else locationSource.setData(locationData);

  const routeKey = coordinates.length > 1 ? `${coordinates.length}:${points[0].timestamp}:${points.at(-1)?.timestamp}` : '';
  if (coordinates.length > 1 && finished && !followLocation && fittedRouteKeys.get(map) !== routeKey) {
    const longitudes = coordinates.map(point => point[0]), latitudes = coordinates.map(point => point[1]);
    map.fitBounds([[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]], { padding: 48, maxZoom: 16, duration: 250 });
    fittedRouteKeys.set(map, routeKey);
  } else if (currentLocation && followLocation) {
    map.easeTo({ center: [currentLocation.longitude, currentLocation.latitude], zoom: Math.max(15, map.getZoom()), duration: 250 });
  } else if (currentLocation && map.getZoom() < 4) {
    map.easeTo({ center: [currentLocation.longitude, currentLocation.latitude], zoom: 15, duration: 250 });
  } else if (coordinates.length === 1 && !currentLocation) {
    map.easeTo({ center: coordinates[0], zoom: 15, duration: 250 });
  }
}
