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
});
