import { localStore } from './localStore';
import type { DataStore } from './DataStore';

// Supabase is added in M01. Until then guest storage is the reliable default.
export function getStore(): DataStore { return localStore; }
