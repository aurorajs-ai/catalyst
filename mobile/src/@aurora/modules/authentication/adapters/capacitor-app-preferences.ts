import { Preferences } from '@capacitor/preferences';
import { AppPreferences } from '../ports/app-preferences';

/** UserDefaults on iOS, SharedPreferences on Android: both are removed with the application. */
export class CapacitorAppPreferences extends AppPreferences {
  override async get(key: string): Promise<string | null> {
    return (await Preferences.get({ key })).value;
  }
  override async set(key: string, value: string): Promise<void> {
    await Preferences.set({ key, value });
  }
}
