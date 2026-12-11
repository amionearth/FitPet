import { z } from 'zod';
import type { Activity, Challenge, Pet, Species } from './types';
import { PET_STATS, type PetStat } from '../config/game';
import { supabase } from '../lib/supabase';

const petRowSchema = z.object({
  id: z.string().uuid(), owner_id: z.string().uuid(), name: z.string().min(1).max(24),
  species: z.enum(['dog','cat','fox','rabbit','bear','bird']),
  stage: z.enum(['Egg','Baby','Teen','Adult','Legend']),
  total_xp: z.coerce.number().int().nonnegative(), growth_xp: z.coerce.number().int().nonnegative(),
  stats: z.object({ strength:z.coerce.number(), speed:z.coerce.number(), stamina:z.coerce.number(), defense:z.coerce.number(), agility:z.coerce.number(), health:z.coerce.number() }),
  hunger: z.coerce.number().min(0).max(100), alive: z.boolean(),
  last_active_at: z.string().min(1), created_at: z.string().min(1),
});

const challengeRowSchema = z.object({
  id:z.string().uuid(), challenge_day:z.string(), exercise_id:z.string(), title:z.string(),
  target:z.coerce.number(), progress:z.coerce.number(), completed_at:z.string().nullable(), created_at:z.string(),
});

const serverAwardSchema = z.object({
  status:z.enum(['awarded','already_awarded']), activity_id:z.string().uuid(),
  session_xp:z.coerce.number().int().nonnegative(), growth_xp:z.coerce.number().int().nonnegative(),
  coins_awarded:z.coerce.number().int().nonnegative(), coins_balance:z.coerce.number().int().nonnegative(),
  streak:z.coerce.number().int().nonnegative(), pet:petRowSchema, challenge:challengeRowSchema,
  trust_level:z.literal('client_reported'), ruleset_version:z.literal(1),
});

export function mapCloudPet(row: unknown): Pet {
  const value=petRowSchema.parse(row);
  return { id:value.id,name:value.name,species:value.species as Species,stage:value.stage,
    totalXp:value.total_xp,growthXp:value.growth_xp,stats:value.stats as Record<PetStat,number>,
    hunger:value.hunger,alive:value.alive,lastActiveAt:value.last_active_at,createdAt:value.created_at };
}

export function parseCloudAward(value: unknown) {
  const award=serverAwardSchema.parse(value);
  const challenge:Challenge={ id:award.challenge.id,kind:'daily',title:award.challenge.title,
    exerciseId:award.challenge.exercise_id,target:award.challenge.target,progress:award.challenge.progress,
    createdAt:award.challenge.created_at,...(award.challenge.completed_at?{completedAt:award.challenge.completed_at}:{}) };
  return { status:award.status,activityId:award.activity_id,sessionXp:award.session_xp,growthXp:award.growth_xp,
    coinsAwarded:award.coins_awarded,coinsBalance:award.coins_balance,streak:award.streak,
    pet:mapCloudPet(award.pet),challenge,trustLevel:award.trust_level,rulesetVersion:award.ruleset_version } as const;
}

export async function loadCloudPet(userId:string):Promise<Pet|null> {
  if(!supabase)throw new Error('Supabase is not configured.');
  const {data,error}=await supabase.from('player_pets').select('*').eq('owner_id',userId).eq('is_active',true).maybeSingle();
  if(error)throw error;
  return data?mapCloudPet(data):null;
}

export async function createCloudStarterPet(pet:Pet):Promise<Pet> {
  if(!supabase)throw new Error('Supabase is not configured.');
  const requestId=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(pet.id)?pet.id:crypto.randomUUID();
  const {data,error}=await supabase.rpc('create_starter_pet',{p_client_create_id:requestId,p_name:pet.name,p_species:pet.species});
  if(error)throw error;
  const response=z.object({status:z.enum(['created','already_created']),pet:petRowSchema}).parse(data);
  return mapCloudPet(response.pet);
}

export async function awardCloudActivity(input:{requestId:string;petId:string;exerciseId:string;amount:number;durationSeconds:number;source:Exclude<Activity['source'],'demo'>;weightKg?:number}) {
  if(!supabase)throw new Error('Supabase is not configured.');
  const {data,error}=await supabase.rpc('award_activity',{
    p_client_request_id:input.requestId,p_pet_id:input.petId,p_exercise_id:input.exerciseId,
    p_amount:input.amount,p_duration_seconds:input.durationSeconds,p_source:input.source,p_weight_kg:input.weightKg??null,
  });
  if(error)throw error;
  return parseCloudAward(data);
}

export async function purchaseCloudCosmetic(requestId:string,itemId:string) {
  if(!supabase)throw new Error('Supabase is not configured.');
  const {data,error}=await supabase.rpc('purchase_cosmetic',{p_client_request_id:requestId,p_item_id:itemId});
  if(error)throw error;
  return z.object({status:z.enum(['purchased','already_purchased','already_owned','insufficient_coins']),item_id:z.string().optional(),coins_balance:z.coerce.number().int().nonnegative(),price:z.coerce.number().int().nonnegative().optional()}).parse(data);
}

export const cloudStatKeys=PET_STATS;
