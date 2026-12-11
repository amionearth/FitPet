import { useEffect, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { analyzePose, calibrationPassed, ExponentialSmoother, ExerciseStateMachine, exercisePoseRule, type PoseLandmarks } from '../tracking/pose';
import '../camera.css';

type Props = { exerciseId: string; onFinish: (amount: number) => void; onClose: () => void };
const tips: Record<string, string> = {
  squat: 'Stand side-on, 2–2.5 m away. Keep your whole body in frame.', pushup: 'Place the phone low and side-on. Keep shoulder, hip and ankle visible.',
  burpee: 'Stand side-on, 2.5–3 m away with room to move. This counter is beta; verify every rep.', pullup: 'Face the phone with your full body and bar visible. This counter is beta.',
  plank: 'Place the phone low and side-on. Keep head, shoulder, hip and ankle in frame.', lunge: 'Stand side-on with room to step forward and both feet visible.',
  curl: 'Face the phone with both shoulders, elbows and wrists in frame.', shoulder_press: 'Face the phone with both elbows and wrists visible at the bottom and top.',
  lateral_raise: 'Face the phone with both arms visible. The counter is beta.', triceps_ext: 'Stand side-on with the elbow and wrist visible overhead. The counter is beta.',
  rdl: 'Stand side-on with shoulder, hip and knee visible. The counter is beta.',
};
const CONNECTIONS: Array<[number, number]> = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];

export function PoseCounter({ exerciseId, onFinish, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), stream = useRef<MediaStream | null>(null);
  const videoUrl = useRef<string | null>(null);
  const task = useRef<PoseLandmarker | null>(null), raf = useRef(0), lastFrame = useRef(-1), lastUi = useRef(0);
  const smoother = useRef(new ExponentialSmoother(0.4)), machine = useRef(new ExerciseStateMachine(exerciseId));
  const calibration = useRef<{ started: number; values: number[] } | null>(null), calibrated = useRef(false);
  const [status, setStatus] = useState('Requesting camera…'), [amount, setAmount] = useState(0), [angleValue, setAngleValue] = useState<number | null>(null);
  const [confidence, setConfidence] = useState(0), [phase, setPhase] = useState('ready'), [error, setError] = useState('');
  const [sourceName, setSourceName] = useState('Live camera');
  const debug = new URLSearchParams(location.search).has('debug');
  const rule = exercisePoseRule(exerciseId);

  useEffect(() => {
    let live = true;
    const start = async () => {
      try {
        if (!rule) throw new Error('Camera tracking is not configured for this movement. Use the manual workout log.');
        const element = video.current;
        if (!element) throw new Error('Camera preview could not start.');
        try {
          if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera needs HTTPS and a supported browser.');
          stream.current = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } } });
          if (!live) { stream.current.getTracks().forEach(track => track.stop()); return; }
          element.srcObject = stream.current;
          await element.play();
        } catch (cameraError) {
          setError(cameraError instanceof Error ? cameraError.message : 'Camera permission was unavailable.');
          setStatus('Camera unavailable · choose a local video file or use manual logging.');
        }
        setStatus('Loading the on-device pose model…');
        const { FilesetResolver, PoseLandmarker: Landmarker } = await import('@mediapipe/tasks-vision');
        const files = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        const options = { baseOptions: { modelAssetPath: '/models/pose_landmarker_lite.task', delegate: 'GPU' as const }, runningMode: 'VIDEO' as const, numPoses: 1, minPoseDetectionConfidence: 0.55, minPosePresenceConfidence: 0.55, minTrackingConfidence: 0.55 };
        try { task.current = await Landmarker.createFromOptions(files, options); }
        catch { task.current = await Landmarker.createFromOptions(files, { ...options, baseOptions: { ...options.baseOptions, delegate: 'CPU' } }); }
        if (!live) return;
        if (stream.current || element.src) setStatus('Stand in the start position and hold still for calibration.');
        else setStatus('Camera unavailable · choose a local video file or use manual logging.');
        const loop = () => {
          if (!live) return;
          const element = video.current;
          if (element && element.readyState >= 2 && element.currentTime !== lastFrame.current) {
            lastFrame.current = element.currentTime;
            const now = performance.now();
            const landmarks = task.current?.detectForVideo(element, now).landmarks[0] as PoseLandmarks | undefined;
            const target = canvas.current;
            const context = target?.getContext('2d');
            if (target && context && element.videoWidth && element.videoHeight) {
              if (target.width !== element.videoWidth || target.height !== element.videoHeight) { target.width = element.videoWidth; target.height = element.videoHeight; }
              context.clearRect(0, 0, target.width, target.height);
              if (landmarks) {
                context.lineWidth = 2; context.strokeStyle = '#d8f36a'; context.fillStyle = '#d8f36a';
                for (const [a, b] of CONNECTIONS) {
                  if ((landmarks[a]?.visibility ?? 0) < 0.45 || (landmarks[b]?.visibility ?? 0) < 0.45) continue;
                  context.beginPath(); context.moveTo(landmarks[a].x * target.width, landmarks[a].y * target.height); context.lineTo(landmarks[b].x * target.width, landmarks[b].y * target.height); context.stroke();
                }
                for (const point of landmarks) {
                  if ((point.visibility ?? 0) < 0.5) continue;
                  context.beginPath(); context.arc(point.x * target.width, point.y * target.height, 3.5, 0, Math.PI * 2); context.fill();
                }
              }
            }
            if (landmarks) {
              const signal = analyzePose(exerciseId, landmarks, element.videoWidth / element.videoHeight);
              if (signal) {
                const smoothed = smoother.current.update(signal.angle);
                if (!calibrated.current) {
                  if (signal.visible) {
                    const state = calibration.current ?? { started: now, values: [] };
                    state.values.push(smoothed); calibration.current = state;
                    if (now - state.started >= 1800 && state.values.length >= 20) {
                      const average = state.values.reduce((sum, value) => sum + value, 0) / state.values.length;
                      if (calibrationPassed(exerciseId, average)) {
                        calibrated.current = true; setStatus('Tracking ready · move through a comfortable full range.');
                      } else {
                        calibration.current = { started: now, values: [] };
                        setStatus(rule.calibration === 'extended' ? 'Move into a fully extended start position and hold.' : 'Move into the relaxed or lowered start position and hold.');
                      }
                    }
                  } else {
                    calibration.current = null;
                    const message = signal.framing === 'too-far' ? 'Move closer so your body fills more of the frame.' : signal.framing === 'out-of-frame' ? 'Move your full body into the frame.' : 'Pose confidence is low. Improve the light and face the suggested angle.';
                    if (now - lastUi.current > 350) { setStatus(message); lastUi.current = now; }
                  }
                } else {
                  const update = machine.current.update(smoothed, now, signal.confidence, signal.visible);
                  const nextAmount = rule.kind === 'hold' ? update.holdSeconds : update.count;
                  setAmount(previous => previous === nextAmount ? previous : nextAmount);
                  setPhase(previous => previous === update.phase ? previous : update.phase);
                }
                if (now - lastUi.current > 350) { setAngleValue(smoothed); setConfidence(signal.confidence); lastUi.current = now; }
              }
            } else if (now - lastUi.current > 350) {
              calibration.current = null; setStatus('No pose detected. Adjust the phone and keep your body in frame.'); lastUi.current = now;
            }
          }
          raf.current = requestAnimationFrame(loop);
        };
        raf.current = requestAnimationFrame(loop);
      } catch (cause) {
        if (live) { setError(cause instanceof Error ? cause.message : 'Camera setup failed.'); setStatus('Camera unavailable'); }
      }
    };
    void start();
    return () => { live = false; cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach(track => track.stop()); if (videoUrl.current) URL.revokeObjectURL(videoUrl.current); task.current?.close(); task.current = null; };
  }, [exerciseId, rule]);

  const useLocalVideo = (file?: File) => {
    if (!file || !video.current) return;
    stream.current?.getTracks().forEach(track => track.stop()); stream.current = null;
    if (videoUrl.current) URL.revokeObjectURL(videoUrl.current);
    videoUrl.current = URL.createObjectURL(file);
    video.current.srcObject = null; video.current.src = videoUrl.current; video.current.loop = true;
    void video.current.play().then(() => {
      calibrated.current = false; calibration.current = null; smoother.current.reset(); machine.current = new ExerciseStateMachine(exerciseId); setAmount(0); setSourceName('Local video'); setError(''); setStatus('Video ready. Stand or move into the start position for calibration.');
    }).catch(() => { setError('This video could not be played in your browser.'); setStatus('Video unavailable'); });
  };

  return <div className="panel pose-panel">
    <div className="pose-title"><div><span className="eyebrow">ON-DEVICE CAMERA · NO VIDEO UPLOAD</span><h3>{exerciseId.replace('_', ' ')}</h3></div><span className="pose-camera-status"><i/>{calibrated.current ? 'READY' : 'CALIBRATING'}</span></div>
    <p className="pose-tip">{tips[exerciseId] ?? 'Keep the joints used for this movement in view.'} <span className="pose-source">{sourceName}</span></p>
    <label className="button button-soft video-picker">Use prerecorded video<input type="file" accept="video/*" onChange={event => useLocalVideo(event.target.files?.[0])}/></label>
    <div className="pose-video"><video ref={video} playsInline muted/><canvas ref={canvas}/><div className="pose-count"><strong>{amount}</strong><small>{rule?.kind === 'hold' ? 'SECONDS' : 'REPS'}</small></div></div>
    <p className="pose-status" role="status">{status}</p>
    {debug && <p className="pose-debug">DEBUG · {phase} · angle {angleValue === null ? '—' : `${Math.round(angleValue)}°`} · confidence {Math.round(confidence * 100)}%</p>}
    {error && <p className="pose-error" role="alert">{error} Use manual logging instead.</p>}
    <p className="muted">Camera frames are processed locally. This angle based beta tracker is not a medical or form assessment; check your movement before saving. Stop if you feel pain or dizziness.</p>
    <div className="button-row"><button className="button button-bright" disabled={amount === 0} onClick={() => onFinish(amount)}>Finish · save {amount} {rule?.kind === 'hold' ? 'seconds' : 'reps'}</button><button className="button button-soft" onClick={onClose}>Cancel</button></div>
  </div>;
}
