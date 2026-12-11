import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { CapacitorPedometer } from '@capgo/capacitor-pedometer';
import { mergeStepReading, readTodaySteps, writeTodaySteps, type DailyStepRecord } from '../tracking/steps';

type Status = 'web' | 'ready' | 'starting' | 'running' | 'denied' | 'unavailable' | 'error';

export function StepCounterCard({ goal = 7000, hidden = false }: { goal?: number; hidden?: boolean }) {
  const [record, setRecord] = useState<DailyStepRecord>(() => typeof localStorage === 'undefined' ? { date: '', sensorSteps: 0, source: 'device-sensor', updatedAt: '' } : readTodaySteps(localStorage));
  const [status, setStatus] = useState<Status>(() => Capacitor.isNativePlatform() ? 'ready' : 'web');
  const [detail, setDetail] = useState('');
  const lastSensorValue = useRef<number | null>(null);
  const recordRef = useRef(record);
  const permissionRequested = useRef(false);
  const listener = useRef<PluginListenerHandle | null>(null);

  useEffect(() => { recordRef.current = record; }, [record]);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let live = true;
    void CapacitorPedometer.isAvailable().then(result => {
      if (live && !result.stepCounting) setStatus('unavailable');
    }).catch(() => { if (live) setStatus('unavailable'); });
    return () => {
      live = false;
      if (listener.current) void listener.current.remove();
      listener.current = null;
      void CapacitorPedometer.stopMeasurementUpdates().catch(() => undefined);
    };
  }, []);

  const startSensor = async () => {
    if (!Capacitor.isNativePlatform()) return;
    setStatus('starting'); setDetail('');
    try {
      const availability = await CapacitorPedometer.isAvailable();
      if (!availability.stepCounting) { setStatus('unavailable'); return; }
      const currentPermission = await CapacitorPedometer.checkPermissions();
      const permission = currentPermission.activityRecognition === 'granted'
        ? currentPermission
        : await CapacitorPedometer.requestPermissions();
      permissionRequested.current = true;
      if (permission.activityRecognition !== 'granted') { setStatus('denied'); return; }
      lastSensorValue.current = null;
      listener.current = await CapacitorPedometer.addListener('measurement', measurement => {
        if (typeof measurement.numberOfSteps !== 'number') return;
        const today = readTodaySteps(localStorage);
        if (recordRef.current.date !== today.date) lastSensorValue.current = null;
        const merged = mergeStepReading(today.sensorSteps, lastSensorValue.current, measurement.numberOfSteps);
        lastSensorValue.current = merged.lastSensorValue;
        const next = { ...today, sensorSteps: merged.total, updatedAt: new Date().toISOString() };
        recordRef.current = next;
        writeTodaySteps(localStorage, next);
        setRecord(next);
      });
      await CapacitorPedometer.startMeasurementUpdates();
      setStatus('running');
      localStorage.setItem('fitpet:steps-sensor-enabled', '1');
      setDetail(permissionRequested.current ? 'Device sensor active. The saved total is restored after a restart; steps missed while FitPet is stopped may not be reported by this sensor.' : '');
    } catch (error) {
      setStatus('error');
      setDetail(error instanceof Error ? error.message : 'The device step sensor could not start.');
    }
  };

  const startSensorRef = useRef(startSensor);
  startSensorRef.current = startSensor;
  useEffect(() => {
    if (Capacitor.isNativePlatform() && localStorage.getItem('fitpet:steps-sensor-enabled') === '1') void startSensorRef.current();
  }, []);

  const progress = Math.min(100, record.sensorSteps / Math.max(1, goal) * 100);
  return <section className="step-card panel" aria-label="Device step count" hidden={hidden}>
    <div className="step-card-top"><div><span className="eyebrow">TODAY · DEVICE STEPS</span><strong>{record.sensorSteps.toLocaleString()}</strong><small>of {goal.toLocaleString()} step goal</small></div><span className="step-icon" aria-hidden="true">↗</span></div>
    <div className="step-track"><i style={{ width: `${progress}%` }}/></div>
    {status === 'web' && <p className="muted">Step sensor available in the FitPet mobile app. This browser does not provide verified step counts.</p>}
    {status === 'ready' && <button className="button button-soft step-enable" onClick={() => void startSensor()}>Connect device step sensor</button>}
    {status === 'starting' && <p className="muted" role="status">Checking step sensor and permission…</p>}
    {status === 'running' && <p className="sensor-status"><i/> Sensor connected · on this device</p>}
    {status === 'denied' && <p className="muted" role="alert">Activity recognition permission was declined. You can enable it in Android settings.</p>}
    {status === 'unavailable' && <p className="muted">This device does not provide a supported step sensor.</p>}
    {status === 'error' && <p className="muted" role="alert">{detail}</p>}
    {status === 'running' && <p className="step-limit">{detail}</p>}
  </section>;
}
