import type { PetStat } from '../config/game';

export type Profile = { id: string; displayName: string; createdAt: string };
export type Pet = { id: string; name: string; species: 'fox'|'bear'|'bird'; growthXp: number; stats: Record<PetStat, number> };
export type Activity = { id: string; exerciseId: string; amount: number; unit: string; xp: number; createdAt: string };
export type AppData = { profile: Profile | null; pet: Pet | null; activities: Activity[] };
