import { AppPreferences } from '../ports/app-preferences';
import { SessionStorage } from '../ports/session-storage';

/** Stands in for the secure storage of a device in tests: it outlives the objects that use it. */
export class InMemorySessionStorage extends SessionStorage {
  readonly entries = new Map<string, string>();

  override async get(key: string): Promise<string | null> {
    return this.entries.get(key) ?? null;
  }
  override async set(key: string, value: string): Promise<void> {
    this.entries.set(key, value);
  }
  override async remove(key: string): Promise<void> {
    this.entries.delete(key);
  }
  override async clear(): Promise<void> {
    this.entries.clear();
  }
}

export class InMemoryAppPreferences extends AppPreferences {
  readonly entries = new Map<string, string>();

  override async get(key: string): Promise<string | null> {
    return this.entries.get(key) ?? null;
  }
  override async set(key: string, value: string): Promise<void> {
    this.entries.set(key, value);
  }
}
