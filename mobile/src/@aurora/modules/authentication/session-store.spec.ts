import { BrowserSessionStorage } from './adapters/browser-session-storage';
import { SecureSessionStorage, SecureStoragePlugin } from './adapters/secure-session-storage';
import { clearSecureStorageOnFirstRun } from './first-run-cleanup';
import { SessionStore, Tokens } from './session-store';
import {
  InMemoryAppPreferences,
  InMemorySessionStorage,
} from './testing/in-memory-session-storage';

const TOKENS: Tokens = { accessToken: 'access-token-value', refreshToken: 'refresh-token-value' };

/** Behaves like the native plugin: a keyed string store that survives the objects around it. */
class FakeSecureStoragePlugin implements SecureStoragePlugin {
  readonly entries = new Map<string, string>();
  readonly prefix = { value: '' };
  readonly configuration: string[] = [];
  async setKeyPrefix(prefix: string): Promise<void> {
    this.prefix.value = prefix;
  }
  async setSynchronize(sync: boolean): Promise<void> {
    this.configuration.push(`synchronize ${sync}`);
  }
  async setDefaultKeychainAccess(access: number): Promise<void> {
    this.configuration.push(`access ${access}`);
  }
  async getItem(key: string): Promise<string | null> {
    return this.entries.get(this.prefix.value + key) ?? null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.entries.set(this.prefix.value + key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.entries.delete(this.prefix.value + key);
  }
  async clear(): Promise<void> {
    for (const key of [...this.entries.keys()]) {
      if (key.startsWith(this.prefix.value)) this.entries.delete(key);
    }
  }
}

const THIS_DEVICE_ONLY = 1;
const neverFirstRun = { run: async () => undefined };

describe('SessionStore', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('starts without a session when nothing was stored', async () => {
    const store = new SessionStore(new InMemorySessionStorage(), neverFirstRun);
    await store.hydrate();

    expect(store.tokens()).toBeNull();
  });

  it('opens with the same session after a restart', async () => {
    const device = new InMemorySessionStorage();
    const before = new SessionStore(device, neverFirstRun);
    await before.hydrate();
    await before.save(TOKENS);

    const afterRestart = new SessionStore(device, neverFirstRun);
    await afterRestart.hydrate();

    expect(afterRestart.tokens()).toEqual(TOKENS);
  });

  it('forgets the session on clear, also after a restart', async () => {
    const device = new InMemorySessionStorage();
    const store = new SessionStore(device, neverFirstRun);
    await store.hydrate();
    await store.save(TOKENS);
    await store.clear();

    const afterRestart = new SessionStore(device, neverFirstRun);
    await afterRestart.hydrate();

    expect(store.tokens()).toBeNull();
    expect(afterRestart.tokens()).toBeNull();
  });

  it('stays empty when it is cleared while a save is still writing', async () => {
    const device = new InMemorySessionStorage();
    const store = new SessionStore(device, neverFirstRun);

    const saving = store.save({ accessToken: 'late-access', refreshToken: 'late-refresh' });
    await store.clear();
    await saving;

    expect(store.tokens()).toBeNull();
    expect(await device.get('session')).toBeNull();
  });

  it('treats an unreadable stored value as no session', async () => {
    const device = new InMemorySessionStorage();
    await device.set('session', '{not json');
    const store = new SessionStore(device, neverFirstRun);
    await store.hydrate();

    expect(store.tokens()).toBeNull();
  });

  it('treats a value the platform cannot decrypt as no session and removes it', async () => {
    const plugin = new FakeSecureStoragePlugin();
    const storage = new SecureSessionStorage(plugin, THIS_DEVICE_ONLY);
    await storage.set('session', JSON.stringify(TOKENS));
    plugin.getItem = async () => {
      throw new Error('Keystore key not found');
    };
    const store = new SessionStore(storage, neverFirstRun);

    await expect(store.hydrate()).resolves.toBeUndefined();

    expect(store.tokens()).toBeNull();
    expect(plugin.entries.size).toBe(0);
  });

  it('writes no token to web storage when the device adapter is used', async () => {
    const plugin = new FakeSecureStoragePlugin();
    const store = new SessionStore(
      new SecureSessionStorage(plugin, THIS_DEVICE_ONLY),
      neverFirstRun,
    );
    await store.hydrate();
    await store.save(TOKENS);

    const webStorage = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
    expect(webStorage).not.toContain(TOKENS.accessToken);
    expect(webStorage).not.toContain(TOKENS.refreshToken);
    expect([...plugin.entries.values()].join('')).toContain(TOKENS.refreshToken);
  });

  it('starts without a session after a reinstallation, although the keychain kept its entries', async () => {
    const keychain = new InMemorySessionStorage();
    await keychain.set('session', JSON.stringify(TOKENS));
    const freshInstallationPreferences = new InMemoryAppPreferences();

    const store = new SessionStore(keychain, {
      run: () => clearSecureStorageOnFirstRun(freshInstallationPreferences, keychain),
    });
    await store.hydrate();

    expect(store.tokens()).toBeNull();
    expect(keychain.entries.size).toBe(0);
  });

  it('keeps the session on later launches of the same installation', async () => {
    const keychain = new InMemorySessionStorage();
    const preferences = new InMemoryAppPreferences();
    const firstRun = { run: () => clearSecureStorageOnFirstRun(preferences, keychain) };

    const firstLaunch = new SessionStore(keychain, firstRun);
    await firstLaunch.hydrate();
    await firstLaunch.save(TOKENS);

    const secondLaunch = new SessionStore(keychain, firstRun);
    await secondLaunch.hydrate();

    expect(secondLaunch.tokens()).toEqual(TOKENS);
  });
});

describe('BrowserSessionStorage', () => {
  beforeEach(() => sessionStorage.clear());

  it('keeps values in sessionStorage', async () => {
    const adapter = new BrowserSessionStorage(sessionStorage, false);
    await adapter.set('a', '1');

    expect(await adapter.get('a')).toBe('1');
    await adapter.remove('a');
    expect(await adapter.get('a')).toBeNull();
  });

  it('refuses to exist on a device, where web storage is not a secure place', () => {
    expect(() => new BrowserSessionStorage(sessionStorage, true)).toThrowError(/device/);
  });
});

describe('SecureSessionStorage', () => {
  it('keeps the session on this device: no iCloud synchronization and no migration to another device', async () => {
    const plugin = new FakeSecureStoragePlugin();
    const adapter = new SecureSessionStorage(plugin, THIS_DEVICE_ONLY);
    await adapter.get('session');

    expect(plugin.configuration).toEqual(['synchronize false', `access ${THIS_DEVICE_ONLY}`]);
  });

  it('namespaces its entries so clear never touches other secure items', async () => {
    const plugin = new FakeSecureStoragePlugin();
    await plugin.setKeyPrefix('other_');
    await plugin.setItem('foreign', 'x');

    const adapter = new SecureSessionStorage(plugin, THIS_DEVICE_ONLY);
    await adapter.set('session', 'value');
    await adapter.clear();

    expect(plugin.entries.get('other_foreign')).toBe('x');
    expect(await adapter.get('session')).toBeNull();
  });
});
