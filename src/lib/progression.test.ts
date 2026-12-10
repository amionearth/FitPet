import { describe, expect, it } from 'vitest';
import { growthReward, petLifeState, stageForXp } from './progression';

describe('FitPet progression rules',()=>{
  it('caps sessions and applies daily overflow at half XP',()=>{
    expect(growthReward({work:10000,hardness:3,durationSeconds:0,streakDays:0,growthEarnedToday:1000}).sessionXp).toBe(2000);
    expect(growthReward({work:10,hardness:1,durationSeconds:0,streakDays:0,growthEarnedToday:1000}).growthXp).toBe(5);
  });
  it('uses the demo multiplier while preserving the daily cap rule',()=>{
    expect(growthReward({work:10,hardness:1,durationSeconds:0,streakDays:0,growthEarnedToday:0,demo:true}).growthXp).toBe(100);
  });
  it('maps XP to pet stages',()=>{expect(stageForXp(0)).toBe('Egg');expect(stageForXp(500)).toBe('Teen');expect(stageForXp(8000)).toBe('Legend');});
  it('ages pets through care states',()=>{const now=Date.now();const at=(days:number)=>new Date(now-days*86400000).toISOString();expect(petLifeState(at(0),now)).toBe('fine');expect(petLifeState(at(2),now)).toBe('hungry');expect(petLifeState(at(4),now)).toBe('weak');expect(petLifeState(at(6),now)).toBe('critical');expect(petLifeState(at(8),now)).toBe('dead');});
});
