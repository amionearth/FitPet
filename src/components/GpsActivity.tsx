import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation, type Position } from '@capacitor/geolocation';
import { filterGpsPoint, routeMetrics, type ActivityKind, type GpsPoint } from '../tracking/gps';
import { RouteMap } from './RouteMap';

export type GpsActivityResult = {
  activityId: ActivityKind;
  distanceKm: number;
  durationSeconds: number;
  averageSpeedKmh: number;
  maxSpeedKmh: number;
  paceSecondsPerKm: number;
  averageAccuracyM: number;
  route: Array<{ latitude: number; longitude: number; accuracy: number; timestamp: number }>;
};

type Session = {
  id: string;
  activity: ActivityKind;
  points: GpsPoint[];
  distanceMeters: number;
  elapsedSeconds: number;
  status: 'active' | 'paused';
  activeSince: number | null;
  startedAt: string;
  lastAccuracy: number | null;
  averageAccuracy: number;
  accuracyCount: number;
};

const SESSION_KEY = 'fitpet:gps-session:v1';
const options: Record<ActivityKind, { label: string; max: string }> = {
  walk: { label: 'Walking', max: '4.5 m/s' }, run: { label: 'Running', max: '12 m/s' }, cycle: { label: 'Cycling', max: '28 m/s' },
};

function readSession(): Session | null {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as Session | null;
    if (!value || !Array.isArray(value.points)) return null;
    return { ...value, status: 'paused', activeSince: null };
  } catch { return null; }
}

function formatTime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 3600)).padStart(2, '0')}:${String(Math.floor(total % 3600 / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function friendlyError(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (/denied|permission/i.test(message)) return 'Location permission was denied. Allow location access in your device settings to record a route.';
  if (/disabled|location services/i.test(message)) return 'Location services are off. Turn on device location and resume tracking.';
  return message || 'GPS could not get a fix. Move outdoors and try again.';
}

export function GpsActivity({ onFinish, canTrack, savedRoute = [] }: { onFinish: (result: GpsActivityResult) => void; canTrack: boolean; savedRoute?: GpsPoint[] }) {
  const [session, setSession] = useState<Session | null>(null);
  const [completedPoints, setCompletedPoints] = useState<GpsPoint[]>([]);
  const [kind, setKind] = useState<ActivityKind>('run');
  const [gpsStatus, setGpsStatus] = useState('Choose an activity, then start when you are outdoors.');
  const [error, setError] = useState('');
  const [clock, setClock] = useState(Date.now());
  const watch = useRef<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const metrics = useMemo(() => session ? routeMetrics(session.points, session.elapsedSeconds + (session.status === 'active' && session.activeSince ? (clock - session.activeSince) / 1000 : 0)) : null, [session, clock]);

  const setCurrent = useCallback((next: Session | null) => { sessionRef.current = next; setSession(next); }, []);
  const clearWatch = useCallback(async () => {
    if (!watch.current) return;
    const id = watch.current; watch.current = null;
    try { await Geolocation.clearWatch({ id }); } catch { /* A stopped native watch may already be gone. */ }
  }, []);
  const pause = useCallback(async (message = 'Tracking paused. Resume when you are ready.') => {
    const current = sessionRef.current;
    if (!current || current.status !== 'active') { await clearWatch(); return; }
    const elapsed = current.elapsedSeconds + (current.activeSince ? (Date.now() - current.activeSince) / 1000 : 0);
    setCurrent({ ...current, status: 'paused', activeSince: null, elapsedSeconds: Math.max(0, elapsed) });
    setGpsStatus(message);
    await clearWatch();
  }, [clearWatch, setCurrent]);

  useEffect(() => {
    const restored = readSession();
    if (restored) { setCurrent(restored); setKind(restored.activity); setGpsStatus('A saved activity was recovered. It is paused; resume to continue.'); }
  }, [setCurrent]);
  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    const onVisibility = () => { if (document.hidden) void pause('App is in the background. GPS tracking paused to protect battery and privacy.'); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisibility); void clearWatch(); };
  }, [clearWatch, pause]);

  const acceptPosition = useCallback((position: Position | null, watchError?: Error) => {
    if (watchError) { setError(friendlyError(watchError)); setGpsStatus('GPS signal lost or unavailable. Your saved route is safe.'); return; }
    if (!position) return;
    setError('');
    const next: GpsPoint = { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy, timestamp: position.timestamp, speed: position.coords.speed };
    const current = sessionRef.current;
    if (!current || current.status !== 'active') return;
    const decision = filterGpsPoint(current.points.at(-1), next, current.activity);
    if (!decision.accepted) {
      const labels = { 'poor-accuracy': 'GPS accuracy is low; waiting for a better fix.', duplicate: 'GPS is steady; waiting for movement.', jump: 'A suspicious location jump was ignored.' };
      setGpsStatus(labels[decision.reason ?? 'poor-accuracy']);
      return;
    }
    const previousAccuracySum = current.averageAccuracy * current.accuracyCount;
    const updated: Session = { ...current, points: [...current.points, next], distanceMeters: current.distanceMeters + decision.distanceMeters, lastAccuracy: next.accuracy, averageAccuracy: (previousAccuracySum + next.accuracy) / (current.accuracyCount + 1), accuracyCount: current.accuracyCount + 1 };
    setCurrent(updated);
    setGpsStatus(`GPS good · ±${Math.round(next.accuracy)} m accuracy`);
  }, [setCurrent]);

  const beginWatch = useCallback(async (current: Session) => {
    setError('');
    setGpsStatus('Requesting location and waiting for a clean GPS fix…');
    try {
      if (!navigator.geolocation && !Capacitor.isNativePlatform()) throw new Error('This browser does not provide location services.');
      if (Capacitor.isNativePlatform()) {
        const checked = await Geolocation.checkPermissions();
        if (checked.location !== 'granted' && checked.coarseLocation !== 'granted') {
          const requested = await Geolocation.requestPermissions();
          if (requested.location !== 'granted' && requested.coarseLocation !== 'granted') throw new Error('Location permission denied.');
        }
      }
      const active: Session = { ...current, status: 'active', activeSince: Date.now() };
      setCurrent(active);
      watch.current = await Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0, interval: 3000, minimumUpdateInterval: 3000 }, acceptPosition);
    } catch (watchError) {
      setError(friendlyError(watchError));
      setGpsStatus('Location access is unavailable. The activity remains saved and paused.');
      setCurrent({ ...current, status: 'paused', activeSince: null });
      await clearWatch();
    }
  }, [acceptPosition, clearWatch, setCurrent]);

  const start = async () => {
    if (!canTrack) { setError('Create your local FitPet profile before recording a workout.'); return; }
    const fresh: Session = { id: crypto.randomUUID?.() ?? String(Date.now()), activity: kind, points: [], distanceMeters: 0, elapsedSeconds: 0, status: 'paused', activeSince: null, startedAt: new Date().toISOString(), lastAccuracy: null, averageAccuracy: 0, accuracyCount: 0 };
    setCurrent(fresh);
    await beginWatch(fresh);
  };
  const resume = async () => { if (session) await beginWatch(session); };
  const finish = async () => {
    const current = sessionRef.current;
    if (!current) return;
    const elapsedSeconds = current.elapsedSeconds + (current.status === 'active' && current.activeSince ? (Date.now() - current.activeSince) / 1000 : 0);
    const summary = routeMetrics(current.points, elapsedSeconds);
    if (summary.distanceMeters < 30) { setError('Record at least 30 m of filtered GPS movement before saving this activity.'); return; }
    await clearWatch();
    setCompletedPoints(current.points);
    setCurrent(null);
    setError('');
    setGpsStatus('Activity saved to your local workout history.');
    onFinish({ activityId: current.activity, distanceKm: summary.distanceMeters / 1000, durationSeconds: Math.round(elapsedSeconds), averageSpeedKmh: summary.averageKmh, maxSpeedKmh: summary.maxKmh, paceSecondsPerKm: summary.paceSecondsPerKm, averageAccuracyM: current.averageAccuracy, route: current.points.map(({ latitude, longitude, accuracy, timestamp }) => ({ latitude, longitude, accuracy, timestamp })) });
  };
  const discard = async () => { await clearWatch(); setCurrent(null); setError(''); setGpsStatus('Choose an activity, then start when you are outdoors.'); };
  const shownSeconds = session ? session.elapsedSeconds + (session.status === 'active' && session.activeSince ? Math.max(0, (clock - session.activeSince) / 1000) : 0) : 0;
  const distance = metrics?.distanceMeters ?? 0;
  const speed = metrics?.averageKmh ?? 0;
  const pace = metrics?.paceSecondsPerKm ?? 0;
  const paceText = pace > 0 && pace < 3600 ? `${Math.floor(pace / 60)}:${String(Math.floor(pace % 60)).padStart(2, '0')} /km` : '—';

  const mapPoints = session?.points ?? (completedPoints.length ? completedPoints : savedRoute);
  return <div className="gps-screen">
    <section className="gps-map-panel panel">
      <div className="gps-map-heading"><div><span className="eyebrow">REAL LOCATION · ON DEVICE</span><h2>{session ? options[session.activity].label : 'Outside, in motion'}</h2></div><span className={`gps-quality ${session?.lastAccuracy ? 'gps-quality-on' : ''}`}><i/>{session?.lastAccuracy ? `±${Math.round(session.lastAccuracy)} m` : 'GPS standby'}</span></div>
      <RouteMap points={mapPoints} finished={!session && mapPoints.length > 0}/>
      <p className="gps-status" role="status">{gpsStatus}</p>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
    <div className="gps-metrics panel">
      <div><span>DISTANCE</span><strong>{(distance / 1000).toFixed(2)}<small> km</small></strong></div>
      <div><span>ELAPSED</span><strong>{formatTime(shownSeconds)}</strong></div>
      <div><span>CURRENT SPEED</span><strong>{(metrics?.currentKmh ?? 0).toFixed(1)}<small> km/h</small></strong></div>
      <div><span>AVG SPEED</span><strong>{speed.toFixed(1)}<small> km/h</small></strong></div>
      <div><span>PACE</span><strong>{session?.activity === 'cycle' ? '—' : paceText}</strong></div>
      <div><span>MAX SPEED</span><strong>{(metrics?.maxKmh ?? 0).toFixed(1)}<small> km/h</small></strong></div>
      <div><span>GPS QUALITY</span><strong>{session?.lastAccuracy ? `±${Math.round(session.lastAccuracy)} m` : '—'}</strong></div>
    </div>
    <section className="panel gps-controls">
      {!session ? <>
        <span className="eyebrow">CHOOSE YOUR ACTIVITY</span>
        <div className="activity-pills">{(Object.entries(options) as [ActivityKind, { label: string; max: string }][]).map(([id, item]) => <button key={id} className={kind === id ? 'active' : ''} onClick={() => setKind(id)}>{item.label}</button>)}</div>
        <button className="button button-bright gps-primary" onClick={() => void start()} disabled={!canTrack}>Start {options[kind].label.toLowerCase()}</button>
        {!canTrack && <p className="muted">Create a local profile to save your route and activity history.</p>}
      </> : <>
        <span className="eyebrow">{session.status === 'active' ? 'LIVE TRACKING · FOREGROUND ONLY' : 'ACTIVITY PAUSED'}</span>
        <div className="button-row gps-actions">{session.status === 'active' ? <button className="button button-soft" onClick={() => void pause()}>Pause</button> : <button className="button button-bright" onClick={() => void resume()}>Resume</button>}<button className="button button-bright" disabled={distance < 30} onClick={() => void finish()}>Finish & save</button><button className="button button-soft" onClick={() => void discard()}>Discard</button></div>
        {distance < 30 && <p className="muted">Move at least 30 m before saving a route, so GPS noise does not become exercise distance.</p>}
      </>}
      <p className="gps-limit">Location stays on this device in guest mode. Tracking pauses when FitPet is backgrounded. Route points above 35 m accuracy, duplicates, and activity-specific speed jumps ({options[session?.activity ?? kind].max}) are rejected.</p>
    </section>
  </div>;
}
