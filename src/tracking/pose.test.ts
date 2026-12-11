import { describe, expect, it } from 'vitest';
import { calibrationPassed, ExerciseStateMachine, jointAngle } from './pose';

describe('pose analysis primitives', () => {
  it('computes a right angle', () => {
    expect(jointAngle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeCloseTo(90, 5);
  });
  it('requires the selected start posture during calibration', () => {
    expect(calibrationPassed('squat', 165)).toBe(true);
    expect(calibrationPassed('squat', 100)).toBe(false);
    expect(calibrationPassed('lateral_raise', 20)).toBe(true);
  });
  it('counts one full movement cycle only after the minimum duration', () => {
    const machine = new ExerciseStateMachine('squat');
    expect(machine.update(95, 1000, 0.95, true).count).toBe(0);
    expect(machine.update(165, 2000, 0.95, true).count).toBe(1);
    expect(machine.update(165, 2100, 0.95, true).count).toBe(1);
  });
});
