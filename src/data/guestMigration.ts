import type { AppData } from './types';
import { supabase } from '../lib/supabase';

const MIGRATION_ID_KEY = 'fitpet:guest-migration-id';

export type GuestImportResult = 'imported_unverified' | 'already_imported';

export async function importGuestJourney(userId: string, journey: AppData): Promise<GuestImportResult> {
  if (!supabase) throw new Error('Supabase is not configured.');
  let migrationId = localStorage.getItem(MIGRATION_ID_KEY);
  if (!migrationId) {
    migrationId = crypto.randomUUID();
    localStorage.setItem(MIGRATION_ID_KEY, migrationId);
  }
  const { data, error } = await supabase.rpc('import_guest_snapshot', {
    p_client_migration_id: migrationId,
    p_payload: journey,
  });
  if (error) throw error;
  if (data !== 'imported_unverified' && data !== 'already_imported') {
    throw new Error('The account service returned an unknown guest import result.');
  }
  localStorage.setItem('fitpet:guest-imported:' + userId, migrationId);
  return data;
}

export function guestImportKey(userId: string) {
  return localStorage.getItem('fitpet:guest-imported:' + userId);
}

export function markGuestImportSkipped(userId: string) {
  localStorage.setItem('fitpet:guest-import-skipped:' + userId, 'true');
}

export function wasGuestImportSkipped(userId: string) {
  return localStorage.getItem('fitpet:guest-import-skipped:' + userId) === 'true';
}
