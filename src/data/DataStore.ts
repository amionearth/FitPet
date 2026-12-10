import type { AppData } from './types';

export interface DataStore {
  read(): Promise<AppData>;
  write(data: AppData): Promise<void>;
  clear(): Promise<void>;
}
