import { AppPreferences } from './ports/app-preferences';
import { SessionStorage } from './ports/session-storage';

export const FIRST_RUN_MARK_KEY = 'first-run-done';

/** Runs before the session is read. Abstract so the store never learns what a platform needs. */
export interface FirstRunCleanup {
  run(): Promise<void>;
}

/**
 * iOS keeps Keychain entries after the application is removed, while the preferences go with it.
 * No mark therefore means a new installation: whatever the Keychain still holds belongs to the
 * previous one and must not become a session.
 */
export async function clearSecureStorageOnFirstRun(
  preferences: AppPreferences,
  storage: SessionStorage,
): Promise<void> {
  if ((await preferences.get(FIRST_RUN_MARK_KEY)) !== null) return;
  await storage.clear();
  await preferences.set(FIRST_RUN_MARK_KEY, '1');
}
