import { localStore } from './localStore';
import type { DataStore } from './DataStore';

// FitPet currently uses local guest storage; no account service is configured.
export function getStore(): DataStore { return localStore; }
