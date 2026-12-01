import '@angular/compiler';
import { AnonymousCurrentAccountAdapter } from './anonymous-current-account.adapter';

describe('AnonymousCurrentAccountAdapter', () => {
  let adapter: AnonymousCurrentAccountAdapter;

  beforeEach(() => {
    adapter = new AnonymousCurrentAccountAdapter();
  });

  it('implements the CurrentAccountService port (is instantiable)', () => {
    expect(adapter).toBeDefined();
  });

  describe('displayName signal', () => {
    it('returns an empty string (anonymous identity)', () => {
      expect(adapter.displayName()).toBe('');
    });
  });

  describe('email signal', () => {
    it('returns an empty string (anonymous identity)', () => {
      expect(adapter.email()).toBe('');
    });
  });

  describe('tenants signal', () => {
    it('is empty: an anonymous session belongs to no tenant, also after load()', () => {
      adapter.load();

      expect(adapter.tenants()).toEqual([]);
    });
  });

  describe('load()', () => {
    it('is a no-op: calling it does not throw', () => {
      expect(() => adapter.load()).not.toThrow();
    });

    it('does not alter displayName after load()', () => {
      adapter.load();
      expect(adapter.displayName()).toBe('');
    });

    it('does not alter email after load()', () => {
      adapter.load();
      expect(adapter.email()).toBe('');
    });
  });

  // ── Permission surface (design D1 / D2) ──────────────────────────────────────

  describe('permissions signal', () => {
    it('returns an empty array (anonymous session holds no permissions)', () => {
      expect(adapter.permissions()).toEqual([]);
    });

    it('permissions array is readonly (length is 0, not mutable from the outside)', () => {
      // The signal returns a readonly reference — calling .length is the observable proof
      // without trying to mutate (which TypeScript already blocks at the type level).
      const perms = adapter.permissions();
      expect(perms.length).toBe(0);
    });
  });

  describe('permissionsLoaded signal', () => {
    it('is TRUE immediately — anonymous adapter has no async load to await', () => {
      // Without the permissionsLoaded signal being true immediately, consumers (sidebar,
      // guard) would stall forever waiting for a no-IAM scaffold to "load".
      expect(adapter.permissionsLoaded()).toBe(true);
    });

    it('stays TRUE after calling load()', () => {
      adapter.load();
      expect(adapter.permissionsLoaded()).toBe(true);
    });

    // Non-tautological guard: if the implementation left permissionsLoaded as `false`,
    // this test FAILS — which is the exact regression we need to catch.
    it('would fail if permissionsLoaded were left false (non-tautological check)', () => {
      // We directly assert the value: if it were `false` the assertion below fails.
      const loaded = adapter.permissionsLoaded();
      expect(loaded).not.toBe(false);
    });
  });

  describe('hasPermission()', () => {
    it('returns false for any permission string (anonymous session has none)', () => {
      expect(adapter.hasPermission('hub.access')).toBe(false);
    });

    it('returns false for an empty permission string', () => {
      expect(adapter.hasPermission('')).toBe(false);
    });

    it('returns false even after load() — no permissions are ever populated', () => {
      adapter.load();
      expect(adapter.hasPermission('hub.launchpad.access')).toBe(false);
    });
  });

  // ── Role UI preference surface (MODIFIED requirement, frontend-current-user-display) ────────

  describe('defaultRedirection signal', () => {
    it('is null (no role, no session)', () => {
      expect(adapter.defaultRedirection()).toBeNull();
    });

    it('stays null after load()', () => {
      adapter.load();
      expect(adapter.defaultRedirection()).toBeNull();
    });
  });

  describe('hasHiddenVerticalNavigation signal', () => {
    it('is false (no role, no session)', () => {
      expect(adapter.hasHiddenVerticalNavigation()).toBe(false);
    });

    it('stays false after load()', () => {
      adapter.load();
      expect(adapter.hasHiddenVerticalNavigation()).toBe(false);
    });
  });

  describe('loaded signal', () => {
    it('is TRUE immediately — no async load to await, so a materialization must not stall', () => {
      expect(adapter.loaded()).toBe(true);
    });

    it('stays TRUE after calling load() (no-op adapter, no query is ever issued)', () => {
      adapter.load();
      expect(adapter.loaded()).toBe(true);
    });

    // Non-tautological guard, mirroring the existing permissionsLoaded test above.
    it('would fail if loaded were left false (non-tautological check)', () => {
      const loaded = adapter.loaded();
      expect(loaded).not.toBe(false);
    });
  });

  describe('avatar surface and profile action', () => {
    it('exposes no account id and no avatar, before and after load()', () => {
      expect(adapter.accountId()).toBeNull();
      expect(adapter.avatarSrc()).toBeNull();

      adapter.load();

      expect(adapter.accountId()).toBeNull();
      expect(adapter.avatarSrc()).toBeNull();
    });

    it('exposes blank initials', () => {
      expect(adapter.initials()).toBe('');
    });

    it('openProfile() is a no-op: it returns nothing and raises no error', () => {
      expect(adapter.openProfile()).toBeUndefined();
    });

    it('is built with no injection context, so it can reach neither Apollo nor a dialog', () => {
      // `beforeEach` constructs it with a bare `new`: an `inject()` anywhere in the adapter
      // (a query client, a dialog service) would throw NG0203 right there.
      expect(() => new AnonymousCurrentAccountAdapter().openProfile()).not.toThrow();
    });
  });
});
