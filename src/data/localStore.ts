import type { DataStore } from './DataStore';
import type { AppData } from './types';

const KEY = 'fitpet:v1';
const LEGACY_KEY = 'petfit:v1';
const EMPTY: AppData = { profile: null, pet: null, activities: [], inventory: [], equippedItems: {}, challenge: null, demoMode: false };

export const localStore: DataStore = {
  async read() {
    try {
      const saved = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
      if (saved && !localStorage.getItem(KEY)) localStorage.setItem(KEY, saved);
      return saved ? { ...EMPTY, ...JSON.parse(saved) as Partial<AppData> } : EMPTY;
    } catch {
      return EMPTY;
    }
  },
  async write(data) { localStorage.setItem(KEY, JSON.stringify(data)); },
  async clear() {
    localStorage.removeItem(KEY);
    localStorage.removeItem(LEGACY_KEY);
  },
};
