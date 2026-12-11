import { describe, expect, it } from 'vitest';
import { mapCloudPet, parseCloudAward } from './cloudProgression';

const pet={id:'10000000-0000-4000-8000-000000000001',owner_id:'20000000-0000-4000-8000-000000000001',name:'Pip',species:'fox',stage:'Baby',total_xp:16,growth_xp:16,stats:{strength:11.6,speed:25,stamina:10,defense:10,agility:20,health:10},hunger:88,alive:true,last_active_at:'2026-12-11T00:00:00Z',created_at:'2026-12-10T00:00:00Z'};
const award={status:'awarded',activity_id:'30000000-0000-4000-8000-000000000001',session_xp:15,growth_xp:16,coins_awarded:1,coins_balance:1,streak:1,pet,challenge:{id:'40000000-0000-4000-8000-000000000001',challenge_day:'2026-12-11',exercise_id:'squat',title:'Complete 20 squats today',target:20,progress:0,completed_at:null,created_at:'2026-12-11T00:00:00Z'},trust_level:'client_reported',ruleset_version:1};

describe('server progression responses',()=>{
  it('maps a database pet row into the local companion model',()=>{
    expect(mapCloudPet(pet)).toMatchObject({id:pet.id,species:'fox',totalXp:16,stage:'Baby',stats:{strength:11.6}});
  });
  it('accepts only a versioned server award with explicit client-reported trust',()=>{
    expect(parseCloudAward(award)).toMatchObject({growthXp:16,coinsBalance:1,trustLevel:'client_reported',rulesetVersion:1});
    expect(()=>parseCloudAward({...award,growth_xp:-1})).toThrow();
    expect(()=>parseCloudAward({...award,trust_level:'verified'})).toThrow();
  });
});
