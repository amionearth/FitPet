import { GAME } from '../config/game';

export function growthReward(input:{work:number;hardness:number;formScore?:number;loadFactor?:number;durationSeconds:number;streakDays:number;demo?:boolean;growthEarnedToday:number}) {
  const sessionXp=Math.max(0,Math.min(GAME.sessionXpCap,input.work*input.hardness*(input.formScore??1)*(input.loadFactor??1)));
  const durationBonus=Math.min(input.durationSeconds/3600*GAME.xp.durationBonusPerHour,GAME.xp.durationBonusMax);
  const streakBonus=Math.min(input.streakDays*GAME.xp.streakBonusPerDay,GAME.xp.streakBonusMax);
  const raw=sessionXp*(1+durationBonus+streakBonus)*(input.demo?GAME.demoXpMultiplier:1);
  const left=Math.max(0,GAME.dailyFullXpCap-input.growthEarnedToday);
  const growthXp=Math.round(Math.min(raw,left)+Math.max(0,raw-left)*GAME.overflowXpMultiplier);
  return {sessionXp:Math.round(sessionXp),growthXp};
}

export function petLifeState(lastActiveAt:string, now=Date.now()):'fine'|'hungry'|'weak'|'critical'|'dead' {
  const days=(now-Date.parse(lastActiveAt))/86400000;
  if(days>=7)return 'dead'; if(days>=5)return 'critical'; if(days>=3)return 'weak'; if(days>=1)return 'hungry'; return 'fine';
}

export function stageForXp(xp:number):string { return [...GAME.stages].reverse().find(stage=>xp>=stage.threshold)?.name??'Egg'; }
