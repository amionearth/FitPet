export type DailyStepRecord = { date: string; sensorSteps: number; source: 'device-sensor'; updatedAt: string };
const STORAGE_KEY = 'fitpet:steps:v1';

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function mergeStepReading(previousTotal: number, lastSensorValue: number | null, sensorValue: number): { total: number; delta: number; lastSensorValue: number } {
  if (!Number.isFinite(sensorValue) || sensorValue < 0) return { total: previousTotal, delta: 0, lastSensorValue: lastSensorValue ?? 0 };
  if (lastSensorValue === null || sensorValue < lastSensorValue) return { total: previousTotal, delta: 0, lastSensorValue: sensorValue };
  const delta = Math.max(0, Math.floor(sensorValue - lastSensorValue));
  return { total: previousTotal + delta, delta, lastSensorValue: sensorValue };
}

export function readTodaySteps(storage: Storage, now = new Date()): DailyStepRecord {
  const today = localDateKey(now);
  try {
    const current = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null') as DailyStepRecord | null;
    if (current?.date === today && Number.isFinite(current.sensorSteps)) return current;
  } catch { /* Start a clean daily total if saved data is unreadable. */ }
  return { date: today, sensorSteps: 0, source: 'device-sensor', updatedAt: now.toISOString() };
}

export function writeTodaySteps(storage: Storage, record: DailyStepRecord): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(record));
}
