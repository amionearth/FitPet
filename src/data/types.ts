import type { PetStat } from '../config/game';

export type Goal = 'lose_fat' | 'build_muscle' | 'stay_fit';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type Species = 'dog' | 'cat' | 'fox' | 'rabbit' | 'bear' | 'bird';
export type Profile = {
  id: string; displayName: string; createdAt: string; age?: number; heightCm?: number; weightKg?: number;
  goal?: Goal; level?: FitnessLevel; injuries?: string; onboarded: boolean; coins: number; streak: number;
  avatarUrl?: string; preferredActivities?: string[]; dailyStepTarget?: number; preferredWorkoutDays?: number[];
  streakLastDate?: string; streakFreezeWeek?: string; restTokens: number; rating: number;
  lastWorkoutAt?: string; lastRecommendationStat?: PetStat;
};
export type Pet = {
  id: string; name: string; species: Species; stage: string; totalXp: number; growthXp: number;
  stats: Record<PetStat, number>; hunger: number; lastActiveAt: string; alive: boolean;
  criticalUntil?: string; diedAt?: string; createdAt: string; memorial?: { daysLived: number; totalXp: number };
};
export type Activity = {
  id: string; exerciseId: string; amount: number; unit: string; xp: number; sessionXp: number; growthXp: number;
  durationSeconds: number; formScore: number; weightKg?: number; source: 'camera'|'gps'|'manual'|'demo';
  route?: Array<{ latitude: number; longitude: number; accuracy?: number; timestamp?: number }>;
  averageSpeedKmh?: number; maxSpeedKmh?: number; paceSecondsPerKm?: number; averageGpsAccuracyM?: number;
  provenance?: 'device-gps' | 'camera-landmarks' | 'manual-entry' | 'demo'; createdAt: string;
};
export type ItemType = 'color' | 'background' | 'trail' | 'accessory';
export type Challenge = { id: string; kind: 'daily'|'revival'; title: string; exerciseId: string; target: number; progress: number; createdAt: string; completedAt?: string; expiresAt?: string };
export type AppData = {
  profile: Profile | null; pet: Pet | null; activities: Activity[]; inventory: string[];
  equippedItems: Partial<Record<ItemType, string>>; challenge: Challenge | null; demoMode: boolean;
};
