import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { FIRST_RUN_CLEANUP } from '../authentication/authentication.tokens';
import { SessionStorage } from '../authentication/ports/session-storage';
import { SessionStore } from '../authentication/session-store';
import { InMemorySessionStorage } from '../authentication/testing/in-memory-session-storage';
import { AppLanguage } from '../lang';
import { provideLang } from '../lang/provide-lang';
import { CurrentAccount } from './current-account';
import { AccountSource } from './ports/account-source';
import { ScriptedAccountSource } from './testing/scripted-account-source';

describe('CurrentAccount', () => {
  async function setup(source: ScriptedAccountSource) {
    const storage = new InMemorySessionStorage();
    storage.entries.set('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
    TestBed.configureTestingModule({
      providers: [
        ...provideLang(),
        { provide: SessionStorage, useValue: storage },
        { provide: FIRST_RUN_CLEANUP, useValue: { run: async () => undefined } },
        { provide: AccountSource, useValue: source },
      ],
    });
    const session = TestBed.inject(SessionStore);
    await TestBed.inject(ApplicationInitStatus).donePromise;
    await session.hydrate();
    return {
      account: TestBed.inject(CurrentAccount),
      session,
      transloco: TestBed.inject(TranslocoService),
    };
  }

  it('starts without permissions and without having asked the server', async () => {
    const source = new ScriptedAccountSource([['a.b.get']]);
    const { account } = await setup(source);

    expect(account.status()).toBe('idle');
    expect(account.permissions()).toEqual([]);
    expect(source.calls).toBe(0);
  });

  it('holds the permissions the server answers', async () => {
    const { account } = await setup(new ScriptedAccountSource([['a.b.get', 'a.b.update']]));

    await expect(account.load()).resolves.toBe('loaded');

    expect(account.status()).toBe('loaded');
    expect(account.permissions()).toEqual(['a.b.get', 'a.b.update']);
  });

  it('is unavailable, not empty, when the permissions cannot be loaded, and the session stays', async () => {
    const { account, session } = await setup(new ScriptedAccountSource(['network-error']));

    await expect(account.load()).resolves.toBe('unavailable');

    expect(account.status()).toBe('unavailable');
    expect(account.permissions()).toEqual([]);
    expect(session.tokens()).not.toBeNull();
  });

  it('loads again after a failure, and keeps what it holds after a later failure', async () => {
    const source = new ScriptedAccountSource(['network-error', ['a.b.get'], 'network-error']);
    const { account } = await setup(source);

    await account.load();
    await expect(account.ensureLoaded()).resolves.toBe('loaded');
    await expect(account.load()).resolves.toBe('unavailable');

    expect(account.permissions()).toEqual(['a.b.get']);
    expect(account.status()).toBe('loaded');
  });

  it('does not ask the server again once loaded', async () => {
    const source = new ScriptedAccountSource([['a.b.get']]);
    const { account } = await setup(source);

    await account.ensureLoaded();
    await account.ensureLoaded();

    expect(source.calls).toBe(1);
  });

  it('shares one request among simultaneous callers', async () => {
    const source = new ScriptedAccountSource([['a.b.get']]);
    const { account } = await setup(source);

    await Promise.all([account.ensureLoaded(), account.ensureLoaded(), account.load()]);

    expect(source.calls).toBe(1);
  });

  it('forgets the permissions when the session ends, so the next account loads its own', async () => {
    const source = new ScriptedAccountSource([['a.b.get'], ['c.d.get']]);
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
    const source = new ScriptedAccountSource([['a.b.get']]);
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

  describe('the language of the account', () => {
    // jsdom reports an English device (en-US), and the installation serves es and en
    it('becomes the active one once the account is loaded', async () => {
      const source = new ScriptedAccountSource([{ permissions: ['a.b.get'], language: 'es' }]);
      const { account, transloco } = await setup(source);

      await account.load();

      expect(transloco.getActiveLang()).toBe('es');
    });

    it.each([
      ['has none', null],
      ['is not served by the installation', 'fr'],
    ])('stays as it was when the account language %s', async (_case, language) => {
      const { account, transloco } = await setup(
        new ScriptedAccountSource([{ permissions: ['a.b.get'], language }]),
      );

      await expect(account.load()).resolves.toBe('loaded');

      expect(transloco.getActiveLang()).toBe('en');
    });

    it('never fails the load of the permissions when the language cannot be applied', async () => {
      const { account, transloco } = await setup(
        new ScriptedAccountSource([{ permissions: ['a.b.get'], language: 'es' }]),
      );
      vi.spyOn(TestBed.inject(AppLanguage), 'switchTo').mockRejectedValue(new Error('no catalog'));

      await expect(account.load()).resolves.toBe('loaded');

      expect(account.permissions()).toEqual(['a.b.get']);
      expect(transloco.getActiveLang()).toBe('en');
    });

    it('returns to the language of the device when the session ends', async () => {
      const { account, session, transloco } = await setup(
        new ScriptedAccountSource([{ permissions: ['a.b.get'], language: 'es' }]),
      );
      await account.load();

      await session.clear();
      TestBed.tick();

      expect(transloco.getActiveLang()).toBe('en');
    });

    it('does not apply an answer that arrives after the session ended', async () => {
      const source = new ScriptedAccountSource([{ permissions: ['a.b.get'], language: 'es' }]);
      source.hold = true;
      const { account, session, transloco } = await setup(source);

      const pending = account.load();
      await session.clear();
      TestBed.tick();
      source.release();
      await pending;

      expect(transloco.getActiveLang()).toBe('en');
    });

    it('does not apply a language whose catalog finished loading after the session ended', async () => {
      const { account, session, transloco } = await setup(
        new ScriptedAccountSource([{ permissions: ['a.b.get'], language: 'es' }]),
      );
      const language = TestBed.inject(AppLanguage);
      const switchTo = language.switchTo.bind(language);
      vi.spyOn(language, 'switchTo').mockImplementation(async (lang, isCurrent) => {
        await session.clear();
        TestBed.tick();
        return switchTo(lang, isCurrent);
      });

      await account.load();

      expect(transloco.getActiveLang()).toBe('en');
    });
  });
});
