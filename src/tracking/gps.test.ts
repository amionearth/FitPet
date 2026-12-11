import { describe, expect, it } from 'vitest';
import { accuracyCircleCoordinates, filterGpsPoint, haversineMeters, routeMetrics, type GpsPoint } from './gps';

const point = (latitude: number, timestamp: number, accuracy = 5): GpsPoint => ({ latitude, longitude: 77, accuracy, timestamp });

describe('GPS filtering and metrics', () => {
  it('measures distance between real coordinates in meters', () => {
    expect(haversineMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0.001 })).toBeGreaterThan(110);
  });
  it('rejects poor accuracy, duplicate fixes, and impossible jumps', () => {
    expect(filterGpsPoint(undefined, point(0, 1000, 60), 'run').reason).toBe('poor-accuracy');
    const origin = point(0, 1000);
    expect(filterGpsPoint(origin, point(0, 1000), 'run').reason).toBe('duplicate');
    expect(filterGpsPoint(origin, point(0.01, 2000), 'run').reason).toBe('jump');
  });
  it('accepts plausible movement and computes summary metrics', () => {
    const first = point(0, 1000);
    const second = point(0.0001, 6000);
    const decision = filterGpsPoint(first, second, 'walk');
    expect(decision.accepted).toBe(true);
    const summary = routeMetrics([first, second], 5);
    expect(summary.distanceMeters).toBeGreaterThan(10);
    expect(summary.averageKmh).toBeGreaterThan(0);
    expect(summary.currentKmh).toBeGreaterThan(0);
    expect(summary.paceSecondsPerKm).toBeGreaterThan(0);
  });
  it('builds a closed accuracy radius around a real location', () => {
    const ring = accuracyCircleCoordinates({ latitude: 10, longitude: 77, accuracy: 25 });
    expect(ring).toHaveLength(49);
    expect(ring[0]).toEqual(ring.at(-1));
    expect(haversineMeters({ latitude: 10, longitude: 77 }, { latitude: ring[0][1], longitude: ring[0][0] })).toBeCloseTo(25, 0);
  });
});
