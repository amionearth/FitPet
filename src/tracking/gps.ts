export type ActivityKind = 'walk' | 'run' | 'cycle';
export type GpsPoint = { latitude: number; longitude: number; accuracy: number; timestamp: number; speed?: number | null };
export type GpsDecision = { accepted: boolean; reason?: 'poor-accuracy' | 'duplicate' | 'jump'; distanceMeters: number; point?: GpsPoint };

const maxSpeed: Record<ActivityKind, number> = { walk: 4.5, run: 12, cycle: 28 };
const toRadians = (value: number) => value * Math.PI / 180;

export function haversineMeters(a: Pick<GpsPoint, 'latitude' | 'longitude'>, b: Pick<GpsPoint, 'latitude' | 'longitude'>): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude), lat2 = toRadians(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function filterGpsPoint(previous: GpsPoint | undefined, next: GpsPoint, activity: ActivityKind): GpsDecision {
  if (!Number.isFinite(next.latitude) || !Number.isFinite(next.longitude) || next.accuracy > 35 || next.accuracy < 0) {
    return { accepted: false, reason: 'poor-accuracy', distanceMeters: 0 };
  }
  if (!previous) return { accepted: true, distanceMeters: 0, point: next };
  const elapsedSeconds = Math.max(0.5, (next.timestamp - previous.timestamp) / 1000);
  if (next.timestamp <= previous.timestamp) return { accepted: false, reason: 'duplicate', distanceMeters: 0 };
  const distanceMeters = haversineMeters(previous, next);
  if (distanceMeters < Math.max(2, Math.min(8, next.accuracy * 0.35))) return { accepted: false, reason: 'duplicate', distanceMeters: 0 };
  const reported = next.speed;
  const measuredSpeed = distanceMeters / elapsedSeconds;
  if (measuredSpeed > maxSpeed[activity] || (reported != null && reported > maxSpeed[activity] * 1.25)) {
    return { accepted: false, reason: 'jump', distanceMeters: 0 };
  }
  return { accepted: true, distanceMeters, point: next };
}

export function routeMetrics(points: GpsPoint[], elapsedSeconds: number) {
  const distanceMeters = points.slice(1).reduce((sum, point, index) => sum + haversineMeters(points[index], point), 0);
  const hours = elapsedSeconds / 3600;
  const averageKmh = hours > 0 ? distanceMeters / 1000 / hours : 0;
  const paceSecondsPerKm = distanceMeters > 0 ? elapsedSeconds / (distanceMeters / 1000) : 0;
  const maxKmh = points.reduce((best, point, index) => {
    if (!index) return best;
    const seconds = Math.max(0.5, (point.timestamp - points[index - 1].timestamp) / 1000);
    return Math.max(best, haversineMeters(points[index - 1], point) / seconds * 3.6);
  }, 0);
  const last = points.at(-1), previous = points.at(-2);
  const currentKmh = last && previous
    ? haversineMeters(previous, last) / Math.max(0.5, (last.timestamp - previous.timestamp) / 1000) * 3.6
    : last?.speed != null && last.speed >= 0 ? last.speed * 3.6 : 0;
  return { distanceMeters, averageKmh, maxKmh, currentKmh, paceSecondsPerKm };
}

export function accuracyCircleCoordinates(point: Pick<GpsPoint, 'latitude' | 'longitude' | 'accuracy'>, segments = 48): [number, number][] {
  const earthRadius = 6_371_000;
  const latitude = toRadians(point.latitude);
  const radius = Math.max(0, Math.min(1000, point.accuracy));
  const safeSegments = Math.max(8, Math.floor(segments));
  const ring: [number, number][] = [];
  for (let index = 0; index <= safeSegments; index += 1) {
    const bearing = 2 * Math.PI * index / safeSegments;
    const latitudeOffset = radius / earthRadius * Math.cos(bearing);
    const longitudeOffset = radius / (earthRadius * Math.max(0.000001, Math.cos(latitude))) * Math.sin(bearing);
    ring.push([
      point.longitude + longitudeOffset * 180 / Math.PI,
      Math.max(-90, Math.min(90, point.latitude + latitudeOffset * 180 / Math.PI)),
    ]);
  }
  return ring;
}
