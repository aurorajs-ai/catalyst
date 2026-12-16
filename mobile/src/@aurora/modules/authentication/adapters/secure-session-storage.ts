import { SessionStorage } from '../ports/session-storage';

/** The part of `@aparajita/capacitor-secure-storage` this application uses. */
export interface SecureStoragePlugin {
  setKeyPrefix(prefix: string): Promise<void>;
  /** iOS only: a no-op on Android. */
  setSynchronize(sync: boolean): Promise<void>;
  /** iOS only: a no-op on Android. */
  setDefaultKeychainAccess(access: number): Promise<void>;
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
}

export const SECURE_STORAGE_PREFIX = 'aurora-mobile_';

/** Keychain on iOS, Keystore on Android. Every operation rejects on failure; none falls back to plain storage. */
export class SecureSessionStorage extends SessionStorage {
  private readonly ready: Promise<void>;

  /** @param thisDeviceOnlyAccess the plugin's `KeychainAccess.whenUnlockedThisDeviceOnly` */
  constructor(
    private readonly plugin: SecureStoragePlugin,
    thisDeviceOnlyAccess: number,
  ) {
    super();
    this.ready = (async () => {
      await plugin.setKeyPrefix(SECURE_STORAGE_PREFIX);
      await plugin.setSynchronize(false);
      await plugin.setDefaultKeychainAccess(thisDeviceOnlyAccess);
    })();
  }

  override async get(key: string): Promise<string | null> {
    await this.ready;
    return this.plugin.getItem(key);
  }
  override async set(key: string, value: string): Promise<void> {
    await this.ready;
    await this.plugin.setItem(key, value);
  }
  override async remove(key: string): Promise<void> {
    await this.ready;
    await this.plugin.removeItem(key);
  }
  override async clear(): Promise<void> {
    await this.ready;
    await this.plugin.clear();
  }
}
