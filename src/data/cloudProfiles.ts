import { supabase } from '../lib/supabase';
import type { FitnessLevel, Goal, Profile } from './types';

type CloudProfile = {
  id: string;
  display_name: string;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  fitness_goal: Goal | null;
  fitness_level: FitnessLevel | null;
  avatar_url: string | null;
  preferred_activities: string[];
  daily_step_target: number | null;
  preferred_workout_days: number[];
  onboarding_complete: boolean;
  created_at: string;
  coins?: number;
  server_streak?: number;
};

function toLocalProfile(row: CloudProfile): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
    createdAt: row.created_at,
    age: row.age ?? undefined,
    heightCm: row.height_cm ?? undefined,
    weightKg: row.weight_kg ?? undefined,
    goal: row.fitness_goal ?? undefined,
    level: row.fitness_level ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    preferredActivities: row.preferred_activities ?? [],
    dailyStepTarget: row.daily_step_target ?? undefined,
    preferredWorkoutDays: row.preferred_workout_days ?? [],
    onboarded: row.onboarding_complete,
    coins: row.coins ?? 0,
    streak: row.server_streak ?? 0,
    restTokens: 2,
    rating: 1000,
  };
}

function toCloudFields(profile: Profile) {
  return {
    display_name: profile.displayName,
    age: profile.age ?? null,
    height_cm: profile.heightCm ?? null,
    weight_kg: profile.weightKg ?? null,
    fitness_goal: profile.goal ?? null,
    fitness_level: profile.level ?? null,
    avatar_url: profile.avatarUrl ?? null,
    preferred_activities: profile.preferredActivities ?? [],
    daily_step_target: profile.dailyStepTarget ?? null,
    preferred_workout_days: profile.preferredWorkoutDays ?? [],
    onboarding_complete: profile.onboarded,
  };
}

export async function loadCloudProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data ? toLocalProfile(data as CloudProfile) : null;
}

export async function saveCloudProfile(userId: string, profile: Profile): Promise<'created' | 'updated' | 'kept_cloud'> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: existing, error: readError } = await supabase
    .from('profiles').select('id,onboarding_complete').eq('id', userId).maybeSingle();
  if (readError) throw readError;
  if (!existing) {
    const { error } = await supabase.from('profiles').insert({ id: userId, ...toCloudFields(profile) });
    if (error) throw error;
    return 'created';
  }
  if (existing.onboarding_complete) return 'kept_cloud';
  const { error } = await supabase.from('profiles').update(toCloudFields(profile)).eq('id', userId).eq('onboarding_complete', false);
  if (error) throw error;
  return 'updated';
}
