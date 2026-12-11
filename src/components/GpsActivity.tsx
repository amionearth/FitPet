import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { filterGpsPoint, routeMetrics, type ActivityKind, type GpsPoint } from '../tracking/gps';
import { createId } from '../lib/id';
import { RouteMap } from './RouteMap';

export type GpsActivityResult = {
  requestId: string;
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
  elapsedSeconds: number;
  status: 'active' | 'paused';
  activeSince: number | null;
  startedAt: string;
  lastAccuracy: number | null;
  averageAccuracy: number;
  accuracyCount: number;
};

type PositionSample = {
  coords: { latitude: number; longitude: number; accuracy: number; speed?: number | null };
  timestamp: number;
};
type WatchError = { message?: string; code?: number };
type ActiveWatch = { provider: 'capacitor'; id: string } | { provider: 'browser'; id: number };

const LEGACY_SESSION_KEY = 'fitpet:gps-session:v1';
const options: Record<ActivityKind, { label: string; max: string }> = {
  walk: { label: 'Walking', max: '4.5 m/s' }, run: { label: 'Running', max: '12 m/s' }, cycle: { label: 'Cycling', max: '28 m/s' },
};

function readSession(storageKey: string): Session | null {
  try {
    const raw = localStorage.getItem(storageKey) ?? (storageKey.endsWith(':guest') ? localStorage.getItem(LEGACY_SESSION_KEY) : null);
    const value = JSON.parse(raw ?? 'null') as Session | null;
    if (!value || !Array.isArray(value.points) || !['walk', 'run', 'cycle'].includes(value.activity)) return null;
    return { ...value, status: 'paused', activeSince: null, elapsedSeconds: Math.max(0, Number(value.elapsedSeconds) || 0) };
  } catch { return null; }
}

function readPending(storageKey: string): GpsActivityResult | null {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as GpsActivityResult | null;
    if (!value || typeof value.requestId !== 'string' || !Array.isArray(value.route) || value.route.length < 2) return null;
    if (!['walk', 'run', 'cycle'].includes(value.activityId)) return null;
    return value;
  } catch { return null; }
}

function formatTime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 3600)).padStart(2, '0')}:${String(Math.floor(total % 3600 / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function friendlyError(error: unknown) {
  const value = error as WatchError | null;
  const message = value?.message ?? '';
  if (/secure|https/i.test(message)) return 'Location tracking requires HTTPS (or localhost). Open FitPet over a secure connection and allow location access.';
  if (value?.code === 1 || /denied|permission/i.test(message)) return 'Location permission was denied. Allow location access in your device settings to record a route.';
  if (value?.code === 2 || /disabled|location services/i.test(message)) return 'Location services are off. Turn on device location and resume tracking.';
  if (value?.code === 3 || /timeout/i.test(message)) return 'GPS did not find a location yet. Move outdoors and try again.';
  return message || 'GPS could not get a fix. Move outdoors and try again.';
}

export function GpsActivity({
  onFinish,
  canTrack,
  savedRoute = [],
  persistenceScope = 'guest',
}: {
  onFinish: (result: GpsActivityResult) => boolean | Promise<boolean>;
  canTrack: boolean;
  savedRoute?: GpsPoint[];
  persistenceScope?: string;
}) {
  const sessionKey = `fitpet:gps-session:${persistenceScope}`;
  const pendingKey = `fitpet:gps-pending:${persistenceScope}`;
  const [session, setSession] = useState<Session | null>(() => readSession(sessionKey));
  const [completedPoints, setCompletedPoints] = useState<GpsPoint[]>([]);
  const [pendingSave, setPendingSave] = useState<GpsActivityResult | null>(() => readPending(pendingKey));
  const [currentLocation, setCurrentLocation] = useState<GpsPoint | null>(null);
  const [followLocation, setFollowLocation] = useState(true);
  const [kind, setKind] = useState<ActivityKind>('run');
  const [gpsStatus, setGpsStatus] = useState('Find your location or choose an activity to begin.');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const watch = useRef<ActiveWatch | null>(null);
  const watchGeneration = useRef(0);
  const sessionRef = useRef<Session | null>(session);
  const metrics = useMemo(() => session ? routeMetrics(session.points, session.elapsedSeconds + (session.status === 'active' && session.activeSince ? (clock - session.activeSince) / 1000 : 0)) : null, [session, clock]);

  const setCurrent = useCallback((next: Session | null) => { sessionRef.current = next; setSession(next); }, []);
  const clearWatch = useCallback(async () => {
    watchGeneration.current += 1;
    const active = watch.current;
    watch.current = null;
    if (!active) return;
    if (active.provider === 'capacitor') {
      try { await Geolocation.clearWatch({ id: active.id }); } catch { /* The native watch may already be gone. */ }
    } else if (navigator.geolocation) navigator.geolocation.clearWatch(active.id);
  }, []);

  const pause = useCallback(async (message = 'Tracking paused. Resume when you are ready.') => {
    const current = sessionRef.current;
    if (!current || current.status !== 'active') { await clearWatch(); return; }
    const elapsed = current.elapsedSeconds + (current.activeSince ? (Date.now() - current.activeSince) / 1000 : 0);
    const paused = { ...current, status: 'paused' as const, activeSince: null, elapsedSeconds: Math.max(0, elapsed) };
    try { localStorage.setItem(sessionKey, JSON.stringify(paused)); } catch { /* The in-memory route remains available for this session. */ }
    setCurrent(paused);
    setGpsStatus(message);
    await clearWatch();
  }, [clearWatch, sessionKey, setCurrent]);

  useEffect(() => {
    if (session) localStorage.setItem(sessionKey, JSON.stringify(session));
    else localStorage.removeItem(sessionKey);
  }, [session, sessionKey]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setClock(now);
      const current = sessionRef.current;
      if (current?.status === 'active' && current.activeSince && now - current.activeSince >= 5000) {
        setCurrent({ ...current, elapsedSeconds: current.elapsedSeconds + (now - current.activeSince) / 1000, activeSince: now });
      }
    }, 1000);
    const onVisibility = () => { if (document.hidden) void pause('App is in the background. GPS tracking paused to protect battery and privacy.'); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisibility); void clearWatch(); };
  }, [clearWatch, pause, setCurrent]);

  const acceptPosition = useCallback((position: PositionSample | null, watchError?: WatchError) => {
    if (watchError) {
      setError(friendlyError(watchError));
      setGpsStatus('GPS signal lost or unavailable. Any saved route remains on this device.');
      if (watchError.code === 1 || watchError.code === 2) void pause('Location permission or device location is unavailable. Activity paused.');
      return;
    }
    if (!position) return;
    setError('');
    const next: GpsPoint = { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy, timestamp: position.timestamp, speed: position.coords.speed };
    setCurrentLocation(next);
    const current = sessionRef.current;
    if (!current || current.status !== 'active') {
      setGpsStatus(`Current location found · ±${Math.round(next.accuracy)} m accuracy`);
      return;
    }
    const previous = current.points.at(-1);
    const decision = filterGpsPoint(previous, next, current.activity);
    if (!decision.accepted) {
      const labels = { 'poor-accuracy': 'GPS accuracy is low; waiting for a better fix.', duplicate: 'GPS is steady; waiting for movement.', jump: 'A suspicious location jump was ignored.' };
      setGpsStatus(labels[decision.reason ?? 'poor-accuracy']);
      return;
    }
    const previousAccuracySum = current.averageAccuracy * current.accuracyCount;
    const updated: Session = {
      ...current,
      points: [...current.points, next],
      lastAccuracy: next.accuracy,
      averageAccuracy: (previousAccuracySum + next.accuracy) / (current.accuracyCount + 1),
      accuracyCount: current.accuracyCount + 1,
    };
    setCurrent(updated);
    setGpsStatus(`GPS good · ±${Math.round(next.accuracy)} m accuracy`);
  }, [pause, setCurrent]);

  const beginWatch = useCallback(async (current: Session | null) => {
    await clearWatch();
    const generation = watchGeneration.current;
    setError('');
    setGpsStatus(current ? 'Requesting location and waiting for a clean GPS fix…' : 'Requesting your current location…');
    try {
      if (!Capacitor.isNativePlatform() && !navigator.geolocation) throw new Error('This browser does not provide location services.');
      if (Capacitor.isNativePlatform()) {
        const checked = await Geolocation.checkPermissions();
        if (checked.location !== 'granted' && checked.coarseLocation !== 'granted') {
          const requested = await Geolocation.requestPermissions();
          if (requested.location !== 'granted' && requested.coarseLocation !== 'granted') throw new Error('Location permission denied.');
        }
      }
      if (current) setCurrent({ ...current, status: 'active', activeSince: Date.now() });
      if (Capacitor.isNativePlatform()) {
        const id = await Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0, interval: 3000, minimumUpdateInterval: 3000 }, acceptPosition);
        if (generation !== watchGeneration.current) { await Geolocation.clearWatch({ id }); return; }
        watch.current = { provider: 'capacitor', id };
      } else {
        const id = navigator.geolocation.watchPosition(
          position => acceptPosition(position),
          watchError => acceptPosition(null, watchError),
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
        if (generation !== watchGeneration.current) { navigator.geolocation.clearWatch(id); return; }
        watch.current = { provider: 'browser', id };
      }
    } catch (watchError) {
      setError(friendlyError(watchError));
      setGpsStatus(current ? 'Location access is unavailable. The activity remains saved and paused.' : 'Location access is unavailable. You can still view saved routes.');
      if (current) setCurrent({ ...current, status: 'paused', activeSince: null });
      await clearWatch();
    }
  }, [acceptPosition, clearWatch, setCurrent]);

  const locate = () => { setFollowLocation(true); void beginWatch(null); };
  const start = async () => {
    if (!canTrack) { setError('Create your local FitPet profile before recording a workout.'); return; }
    if (pendingSave) { setError('Save the finished route before starting another activity.'); return; }
    const fresh: Session = { id: createId(), activity: kind, points: [], elapsedSeconds: 0, status: 'paused', activeSince: null, startedAt: new Date().toISOString(), lastAccuracy: null, averageAccuracy: 0, accuracyCount: 0 };
    setCurrent(fresh);
    setFollowLocation(true);
    await beginWatch(fresh);
  };
  const resume = async () => { if (session) await beginWatch(session); };

  const saveResult = async (result: GpsActivityResult) => {
    setPendingSave(result);
    localStorage.setItem(pendingKey, JSON.stringify(result));
    setSaving(true);
    setError('');
    setGpsStatus('Saving the GPS route and activity…');
    try {
      const saved = await onFinish(result);
      if (!saved) { setGpsStatus('The route is safe on this device. Retry saving when the connection is ready.'); return; }
      localStorage.removeItem(pendingKey);
      setPendingSave(null);
      setGpsStatus('GPS activity and route saved.');
    } catch {
      setGpsStatus('The route is safe on this device. Retry saving when the connection is ready.');
      setError('The route could not be saved yet. Your recording is preserved on this device.');
    } finally { setSaving(false); }
  };

  const finish = async () => {
    const current = sessionRef.current;
    if (!current) return;
    const elapsedSeconds = current.elapsedSeconds + (current.status === 'active' && current.activeSince ? (Date.now() - current.activeSince) / 1000 : 0);
    const summary = routeMetrics(current.points, elapsedSeconds);
    if (summary.distanceMeters < 30) { setError('Record at least 30 m of filtered GPS movement before saving this activity.'); return; }
    await clearWatch();
    const result: GpsActivityResult = {
      requestId: current.id,
      activityId: current.activity,
      distanceKm: summary.distanceMeters / 1000,
      durationSeconds: Math.round(elapsedSeconds),
      averageSpeedKmh: summary.averageKmh,
      maxSpeedKmh: summary.maxKmh,
      paceSecondsPerKm: summary.paceSecondsPerKm,
      averageAccuracyM: current.averageAccuracy,
      route: current.points.map(({ latitude, longitude, accuracy, timestamp }) => ({ latitude, longitude, accuracy, timestamp })),
    };
    setCompletedPoints(current.points);
    setFollowLocation(false);
    setCurrent(null);
    await saveResult(result);
  };
  const retrySave = () => { if (pendingSave && !saving) void saveResult(pendingSave); };
  const discard = async () => { await clearWatch(); setCurrent(null); setError(''); setGpsStatus('Choose an activity, then start when you are outdoors.'); };

  const activeSeconds = session ? session.elapsedSeconds + (session.status === 'active' && session.activeSince ? Math.max(0, (clock - session.activeSince) / 1000) : 0) : 0;
  const shownSeconds = session ? activeSeconds : pendingSave?.durationSeconds ?? 0;
  const distanceMeters = session ? metrics?.distanceMeters ?? 0 : pendingSave?.distanceKm ? pendingSave.distanceKm * 1000 : 0;
  const averageSpeed = session ? metrics?.averageKmh ?? 0 : pendingSave?.averageSpeedKmh ?? 0;
  const maxSpeed = session ? metrics?.maxKmh ?? 0 : pendingSave?.maxSpeedKmh ?? 0;
  const pace = session ? metrics?.paceSecondsPerKm ?? 0 : pendingSave?.paceSecondsPerKm ?? 0;
  const currentSpeed = session ? metrics?.currentKmh ?? 0 : 0;
  const paceText = pace > 0 && pace < 3600 ? `${Math.floor(pace / 60)}:${String(Math.floor(pace % 60)).padStart(2, '0')} /km` : '—';
  const pendingPoints: GpsPoint[] = pendingSave?.route ?? [];
  const mapPoints = session?.points ?? (pendingPoints.length ? pendingPoints : completedPoints.length ? completedPoints : savedRoute);
  const displayedLocation = currentLocation ?? session?.points.at(-1) ?? null;
  const accuracy = session?.lastAccuracy ?? currentLocation?.accuracy;

  useEffect(() => {
    if (!session && savedRoute.length > 1) setFollowLocation(false);
  }, [savedRoute, session]);

  return <div className="gps-screen">
    <section className="gps-map-panel panel">
      <div className="gps-map-heading"><div><span className="eyebrow">OPENSTREETMAP · LIVE LOCATION</span><h2>{session ? options[session.activity].label : 'Outside, in motion'}</h2></div><span className={`gps-quality ${accuracy ? 'gps-quality-on' : ''}`}><i/>{accuracy ? `±${Math.round(accuracy)} m` : 'GPS standby'}</span></div>
      <RouteMap points={mapPoints} finished={!session && mapPoints.length > 0} currentLocation={displayedLocation} followLocation={followLocation} onUserPan={() => setFollowLocation(false)}/>
      <div className="gps-map-actions"><button className="button button-soft" onClick={locate}>Find my location</button><button className="button button-soft" disabled={!displayedLocation} onClick={() => setFollowLocation(value => !value)}>{followLocation ? 'Following location' : 'Follow location'}</button></div>
      <p className="gps-status" role="status">{gpsStatus}</p>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
    <div className="gps-metrics panel">
      <div><span>DISTANCE</span><strong>{(distanceMeters / 1000).toFixed(2)}<small> km</small></strong></div>
      <div><span>ELAPSED</span><strong>{formatTime(shownSeconds)}</strong></div>
      <div><span>CURRENT SPEED</span><strong>{currentSpeed.toFixed(1)}<small> km/h</small></strong></div>
      <div><span>AVG SPEED</span><strong>{averageSpeed.toFixed(1)}<small> km/h</small></strong></div>
      <div><span>PACE</span><strong>{session?.activity === 'cycle' || pendingSave?.activityId === 'cycle' ? '—' : paceText}</strong></div>
      <div><span>MAX SPEED</span><strong>{maxSpeed.toFixed(1)}<small> km/h</small></strong></div>
      <div><span>GPS QUALITY</span><strong>{accuracy ? `±${Math.round(accuracy)} m` : '—'}</strong></div>
    </div>
    <section className="panel gps-controls">
      {pendingSave ? <>
        <span className="eyebrow">ROUTE PRESERVED ON THIS DEVICE</span>
        <p className="muted">{options[pendingSave.activityId].label} · {(pendingSave.distanceKm).toFixed(2)} km · {formatTime(pendingSave.durationSeconds)}</p>
        <button className="button button-bright gps-primary" disabled={saving} onClick={retrySave}>{saving ? 'Saving route…' : 'Retry saving this activity'}</button>
      </> : !session ? <>
        <span className="eyebrow">CHOOSE YOUR ACTIVITY</span>
        <div className="activity-pills">{(Object.entries(options) as [ActivityKind, { label: string; max: string }][]).map(([id, item]) => <button key={id} className={kind === id ? 'active' : ''} onClick={() => setKind(id)}>{item.label}</button>)}</div>
        <button className="button button-bright gps-primary" onClick={() => void start()} disabled={!canTrack}>Start {options[kind].label.toLowerCase()}</button>
        {!canTrack && <p className="muted">Create a local profile to save your route and activity history.</p>}
      </> : <>
        <span className="eyebrow">{session.status === 'active' ? 'LIVE TRACKING · FOREGROUND ONLY' : 'ACTIVITY PAUSED'}</span>
        <div className="button-row gps-actions">{session.status === 'active' ? <button className="button button-soft" onClick={() => void pause()}>Pause</button> : <button className="button button-bright" onClick={() => void resume()}>Resume</button>}<button className="button button-bright" disabled={distanceMeters < 30} onClick={() => void finish()}>Finish & save</button><button className="button button-soft" onClick={() => void discard()}>Discard</button></div>
        {distanceMeters < 30 && <p className="muted">Move at least 30 m before saving a route, so GPS noise does not become exercise distance.</p>}
      </>}
      <p className="gps-limit">Guest routes stay on this device. Connected routes are synced to your account. FitPet pauses GPS when backgrounded and rejects fixes above 35 m accuracy, duplicates, and activity-specific speed jumps ({options[session?.activity ?? pendingSave?.activityId ?? kind].max}).</p>
    </section>
  </div>;
}
