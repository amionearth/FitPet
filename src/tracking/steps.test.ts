import { describe, expect, it } from 'vitest';
import { localDateKey, mergeStepReading, readTodaySteps, writeTodaySteps } from './steps';

describe('device step aggregation', () => {
  it('adds deltas from a cumulative sensor reading and ignores resets', () => {
    expect(mergeStepReading(120, null, 80)).toEqual({ total: 120, delta: 0, lastSensorValue: 80 });
    expect(mergeStepReading(120, 80, 95)).toEqual({ total: 135, delta: 15, lastSensorValue: 95 });
    expect(mergeStepReading(135, 95, 3)).toEqual({ total: 135, delta: 0, lastSensorValue: 3 });
  });
  it('persists a daily total and rolls over by local calendar day', () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } } as unknown as Storage;
    const today = new Date(2026, 11, 11, 9);
    const record = { date: localDateKey(today), sensorSteps: 900, source: 'device-sensor' as const, updatedAt: today.toISOString() };
    writeTodaySteps(storage, record);
    expect(readTodaySteps(storage, today).sensorSteps).toBe(900);
    expect(readTodaySteps(storage, new Date(2026, 11, 12, 0)).sensorSteps).toBe(0);
  });
});
