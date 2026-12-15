import { TestBed } from '@angular/core/testing';
import { FIRST_RUN_CLEANUP } from '../authentication/authentication.tokens';
import { SessionStorage } from '../authentication/ports/session-storage';
import { SessionStore } from '../authentication/session-store';
import { InMemorySessionStorage } from '../authentication/testing/in-memory-session-storage';
import { CurrentAccount } from './current-account';
import { PermissionSource } from './ports/permission-source';
import { ScriptedPermissionSource } from './testing/scripted-permission-source';

describe('CurrentAccount', () => {
  async function setup(source: ScriptedPermissionSource) {
    const storage = new InMemorySessionStorage();
    storage.entries.set('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStorage, useValue: storage },
        { provide: FIRST_RUN_CLEANUP, useValue: { run: async () => undefined } },
        { provide: PermissionSource, useValue: source },
      ],
    });
    const session = TestBed.inject(SessionStore);
    await session.hydrate();
    return { account: TestBed.inject(CurrentAccount), session };
  }

  it('starts without permissions and without having asked the server', async () => {
    const source = new ScriptedPermissionSource([['a.b.get']]);
    const { account } = await setup(source);

    expect(account.status()).toBe('idle');
    expect(account.permissions()).toEqual([]);
    expect(source.calls).toBe(0);
  });

  it('holds the permissions the server answers', async () => {
    const { account } = await setup(new ScriptedPermissionSource([['a.b.get', 'a.b.update']]));

    await expect(account.load()).resolves.toBe('loaded');

    expect(account.status()).toBe('loaded');
    expect(account.permissions()).toEqual(['a.b.get', 'a.b.update']);
  });

  it('is unavailable, not empty, when the permissions cannot be loaded, and the session stays', async () => {
    const { account, session } = await setup(new ScriptedPermissionSource(['network-error']));

    await expect(account.load()).resolves.toBe('unavailable');

    expect(account.status()).toBe('unavailable');
    expect(account.permissions()).toEqual([]);
    expect(session.tokens()).not.toBeNull();
  });

  it('loads again after a failure, and keeps what it holds after a later failure', async () => {
    const source = new ScriptedPermissionSource(['network-error', ['a.b.get'], 'network-error']);
    const { account } = await setup(source);

    await account.load();
    await expect(account.ensureLoaded()).resolves.toBe('loaded');
    await expect(account.load()).resolves.toBe('unavailable');

    expect(account.permissions()).toEqual(['a.b.get']);
    expect(account.status()).toBe('loaded');
  });

  it('does not ask the server again once loaded', async () => {
    const source = new ScriptedPermissionSource([['a.b.get']]);
    const { account } = await setup(source);

    await account.ensureLoaded();
    await account.ensureLoaded();

    expect(source.calls).toBe(1);
  });

  it('shares one request among simultaneous callers', async () => {
    const source = new ScriptedPermissionSource([['a.b.get']]);
    const { account } = await setup(source);

    await Promise.all([account.ensureLoaded(), account.ensureLoaded(), account.load()]);

    expect(source.calls).toBe(1);
  });

  it('forgets the permissions when the session ends, so the next account loads its own', async () => {
    const source = new ScriptedPermissionSource([['a.b.get'], ['c.d.get']]);
    const { account, session } = await setup(source);
    await account.load();

    await session.clear();
    TestBed.tick();

    expect(account.status()).toBe('idle');
    expect(account.permissions()).toEqual([]);

    await session.save({ accessToken: 'a2', refreshToken: 'r2' });
    await account.ensureLoaded();
    expect(account.permissions()).toEqual(['c.d.get']);
  });

  it('ignores an answer that arrives after the session ended', async () => {
    const source = new ScriptedPermissionSource([['a.b.get']]);
    source.hold = true;
    const { account, session } = await setup(source);

    const pending = account.load();
    await session.clear();
    TestBed.tick();
    source.release();
    await pending;

    expect(account.permissions()).toEqual([]);
    expect(account.status()).toBe('idle');
  });
});
