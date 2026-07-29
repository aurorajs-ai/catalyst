/**
 * Tests for `isRefreshable` — interface-based capability detection (task 3.3).
 *
 * Scenarios:
 *   1. Object with `refresh(): void` → true.
 *   2. Object without `refresh` → false.
 *   3. Object with a non-function `refresh` property → false.
 *   4. Null / primitive / plain object → false.
 *
 * Every assertion must FAIL if the type guard logic is inverted or removed.
 */
import '@angular/compiler';
import { isRefreshable } from './refreshable-widget';

// ── 1. Refreshable instances ─────────────────────────────────────────────────

describe('isRefreshable — positive detection', () => {
  it('returns true for an object with a refresh() method', () => {
    const instance = { refresh: () => {} };
    // If the guard returned false for a valid RefreshableWidget → FAILS.
    expect(isRefreshable(instance)).toBe(true);
  });

  it('returns true even when refresh() accepts no args (void)', () => {
    const instance = { someOtherProp: 42, refresh: () => undefined };
    expect(isRefreshable(instance)).toBe(true);
  });

  it('returns true for a class instance implementing RefreshableWidget', () => {
    class MyWidget {
      refresh(): void {}
    }
    expect(isRefreshable(new MyWidget())).toBe(true);
  });
});

// ── 2. Non-refreshable instances ─────────────────────────────────────────────

describe('isRefreshable — negative detection', () => {
  it('returns false for an object without refresh', () => {
    const instance = { id: 'hub.launcher', icon: 'lucideChart' };
    // If the guard erroneously returned true → FAILS.
    expect(isRefreshable(instance)).toBe(false);
  });

  it('returns false when refresh is a string (not a function)', () => {
    const instance = { refresh: 'yes' };
    // Guard must check typeof === 'function', not just property existence.
    expect(isRefreshable(instance)).toBe(false);
  });

  it('returns false when refresh is a number', () => {
    expect(isRefreshable({ refresh: 1 })).toBe(false);
  });

  it('returns false for null', () => {
    expect(isRefreshable(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isRefreshable(undefined)).toBe(false);
  });

  it('returns false for a plain string', () => {
    expect(isRefreshable('refresh')).toBe(false);
  });

  it('returns false for a number', () => {
    expect(isRefreshable(42)).toBe(false);
  });

  it('returns false for an empty object', () => {
    expect(isRefreshable({})).toBe(false);
  });
});
