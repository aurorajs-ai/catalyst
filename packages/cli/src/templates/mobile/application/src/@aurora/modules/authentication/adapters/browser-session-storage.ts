import { SessionStorage } from '../ports/session-storage';

/**
 * Development in a desktop browser only. Web storage is readable by any script of the page, so on
 * a device the tokens go to the secure storage instead.
 */
export class BrowserSessionStorage extends SessionStorage {
  constructor(
    private readonly storage: Storage,
    isDevice: boolean,
  ) {
    super();
    if (isDevice) {
      throw new Error(
        'BrowserSessionStorage must not be used on a device: use the secure storage.',
      );
    }
  }

  override async get(key: string): Promise<string | null> {
    return this.storage.getItem(key);
  }
  override async set(key: string, value: string): Promise<void> {
    this.storage.setItem(key, value);
  }
  override async remove(key: string): Promise<void> {
    this.storage.removeItem(key);
  }
  override async clear(): Promise<void> {
    this.storage.clear();
  }
}
