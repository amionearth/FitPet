export type PosePoint = { x: number; y: number; visibility?: number; presence?: number };
export type PoseLandmarks = PosePoint[];

export type PoseSignal = {
  angle: number;
  confidence: number;
  visible: boolean;
  framing: 'ready' | 'too-far' | 'out-of-frame' | 'low-confidence';
};

export type ExercisePoseRule = {
  joints: [number, number, number] | [[number, number, number], [number, number, number]];
  low: number;
  high: number;
  kind: 'reps' | 'hold' | 'composite';
  minimumCycleMs: number;
  calibration: 'extended' | 'flexed';
};

const rules: Record<string, ExercisePoseRule> = {
  squat: { joints: [[23, 25, 27], [24, 26, 28]], low: 100, high: 160, kind: 'reps', minimumCycleMs: 900, calibration: 'extended' },
  pushup: { joints: [[11, 13, 15], [12, 14, 16]], low: 90, high: 155, kind: 'reps', minimumCycleMs: 800, calibration: 'extended' },
  burpee: { joints: [[11, 23, 25], [12, 24, 26]], low: 105, high: 155, kind: 'composite', minimumCycleMs: 1400, calibration: 'extended' },
  pullup: { joints: [[11, 13, 15], [12, 14, 16]], low: 70, high: 155, kind: 'reps', minimumCycleMs: 900, calibration: 'extended' },
  plank: { joints: [[11, 23, 27], [12, 24, 28]], low: 155, high: 180, kind: 'hold', minimumCycleMs: 0, calibration: 'extended' },
  lunge: { joints: [[23, 25, 27], [24, 26, 28]], low: 100, high: 160, kind: 'reps', minimumCycleMs: 900, calibration: 'extended' },
  curl: { joints: [[11, 13, 15], [12, 14, 16]], low: 50, high: 150, kind: 'reps', minimumCycleMs: 700, calibration: 'extended' },
  shoulder_press: { joints: [[11, 13, 15], [12, 14, 16]], low: 90, high: 160, kind: 'reps', minimumCycleMs: 800, calibration: 'flexed' },
  lateral_raise: { joints: [[23, 11, 13], [24, 12, 14]], low: 30, high: 75, kind: 'reps', minimumCycleMs: 700, calibration: 'flexed' },
  triceps_ext: { joints: [[11, 13, 15], [12, 14, 16]], low: 70, high: 155, kind: 'reps', minimumCycleMs: 800, calibration: 'extended' },
  rdl: { joints: [[11, 23, 25], [12, 24, 26]], low: 115, high: 160, kind: 'reps', minimumCycleMs: 1000, calibration: 'extended' },
};

export const exercisePoseRule = (exerciseId: string) => rules[exerciseId] ?? null;

export function jointAngle(a: PosePoint, b: PosePoint, c: PosePoint, aspectRatio = 1): number {
  const ax = a.x * aspectRatio - b.x * aspectRatio;
  const ay = a.y - b.y;
  const cx = c.x * aspectRatio - b.x * aspectRatio;
  const cy = c.y - b.y;
  const magnitude = Math.hypot(ax, ay) * Math.hypot(cx, cy);
  if (magnitude < 1e-6) return 0;
  const cosine = Math.max(-1, Math.min(1, (ax * cx + ay * cy) / magnitude));
  return Math.acos(cosine) * 180 / Math.PI;
}

function pointConfidence(point: PosePoint): number {
  return Math.min(point.visibility ?? point.presence ?? 1, point.presence ?? point.visibility ?? 1);
}

export function analyzePose(exerciseId: string, landmarks: PoseLandmarks, aspectRatio = 1): PoseSignal | null {
  const rule = exercisePoseRule(exerciseId);
  if (!rule || landmarks.length < 33) return null;
  const sides = Array.isArray(rule.joints[0]) ? rule.joints as [[number, number, number], [number, number, number]] : [rule.joints as [number, number, number]];
  const candidates = sides.map(indices => {
    const points = indices.map(index => landmarks[index]);
    return { indices, confidence: Math.min(...points.map(pointConfidence)), angle: jointAngle(points[0], points[1], points[2], aspectRatio) };
  }).sort((a, b) => b.confidence - a.confidence);
  const best = candidates[0];
  const required = [...new Set(sides.flat())].map(index => landmarks[index]).filter(Boolean);
  const visibleCount = required.filter(point => pointConfidence(point) >= 0.55).length;
  const confidence = required.length ? visibleCount / required.length : 0;
  const body = landmarks.slice(11, 33).filter(point => pointConfidence(point) >= 0.45);
  if (best.confidence < 0.45 || confidence < 0.6) return { angle: best.angle, confidence, visible: false, framing: 'low-confidence' };
  const minX = Math.min(...body.map(point => point.x));
  const maxX = Math.max(...body.map(point => point.x));
  const minY = Math.min(...body.map(point => point.y));
  const maxY = Math.max(...body.map(point => point.y));
  if (minX < 0.015 || maxX > 0.985 || minY < 0.015 || maxY > 0.985) {
    return { angle: best.angle, confidence, visible: false, framing: 'out-of-frame' };
  }
  if (maxY - minY < 0.33) return { angle: best.angle, confidence, visible: false, framing: 'too-far' };
  return { angle: best.angle, confidence, visible: true, framing: 'ready' };
}

export class ExponentialSmoother {
  private value: number | null = null;
  constructor(private readonly alpha = 0.4) {}
  update(next: number): number {
    this.value = this.value === null ? next : this.alpha * next + (1 - this.alpha) * this.value;
    return this.value;
  }
  reset() { this.value = null; }
}

export type RepUpdate = { count: number; phase: 'ready' | 'lowering' | 'raising' | 'holding'; holdSeconds: number; quality: number };

export class ExerciseStateMachine {
  private phase: 'ready' | 'lowering' | 'raising' | 'holding' = 'ready';
  private lowAt = 0;
  private lastAt = 0;
  private count = 0;
  private holdMs = 0;
  private qualitySum = 0;
  private qualityFrames = 0;
  constructor(readonly exerciseId: string) {}

  update(angle: number, now: number, confidence: number, valid: boolean): RepUpdate {
    const rule = exercisePoseRule(this.exerciseId);
    if (!rule) return { count: this.count, phase: this.phase, holdSeconds: 0, quality: 0 };
    const dt = this.lastAt ? Math.min(120, Math.max(0, now - this.lastAt)) : 0;
    this.lastAt = now;
    if (!valid || confidence < 0.6) {
      this.phase = 'ready';
      this.lowAt = 0;
      return this.snapshot();
    }
    const extended = angle >= rule.high;
    const flexed = angle <= rule.low;
    if (rule.kind === 'hold') {
      this.phase = extended ? 'holding' : 'ready';
      if (extended) { this.holdMs += dt; this.qualitySum += confidence; this.qualityFrames++; }
      return this.snapshot();
    }
    if (flexed && this.phase !== 'lowering') {
      this.phase = 'lowering';
      this.lowAt = now;
      return this.snapshot();
    }
    if (this.phase === 'lowering' && extended) {
      const duration = now - this.lowAt;
      if (duration >= rule.minimumCycleMs) {
        this.count++;
        this.qualitySum += confidence;
        this.qualityFrames++;
        this.phase = 'raising';
      } else {
        this.phase = 'ready';
      }
      return this.snapshot();
    }
    if (this.phase === 'raising' && angle < rule.high - 12) this.phase = 'ready';
    return this.snapshot();
  }

  private snapshot(): RepUpdate {
    return { count: this.count, phase: this.phase, holdSeconds: Math.floor(this.holdMs / 1000), quality: this.qualityFrames ? this.qualitySum / this.qualityFrames : 0 };
  }
}

export function calibrationPassed(exerciseId: string, averageAngle: number): boolean {
  const rule = exercisePoseRule(exerciseId);
  if (!rule) return false;
  return rule.calibration === 'extended' ? averageAngle >= rule.high - 18 : averageAngle <= rule.low + 18;
}
