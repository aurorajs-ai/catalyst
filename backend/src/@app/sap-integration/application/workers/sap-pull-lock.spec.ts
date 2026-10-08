import { SAP_PULL_LOCK_NAMESPACE, sapPullLockKey } from './sap-pull-lock.js';

const INT32_MIN = -(2 ** 31);
const INT32_MAX = 2 ** 31 - 1;

describe('sapPullLockKey()', () => {
  it('(a) uses the fixed pull namespace as the first key', () => {
    // Pinned on purpose: changing it would let old and new instances take different locks
    // for the same source during a rolling deploy.
    expect(SAP_PULL_LOCK_NAMESPACE).toBe(1396789328);
    expect(sapPullLockKey('src-0')[0]).toBe(1396789328);
  });

  it('(b) derives the second key from the first 4 bytes of sha256(sourceId) as a signed int32', () => {
    expect(sapPullLockKey('src-0')[1]).toBe(1397554259);
    expect(sapPullLockKey('src-1')[1]).toBe(-883822592);
    expect(sapPullLockKey('src-5')[1]).toBe(-889950106);
  });

  it('(c) is deterministic', () => {
    expect(sapPullLockKey('src-3')).toEqual(sapPullLockKey('src-3'));
  });

  it('(d) differs for different source ids', () => {
    expect(sapPullLockKey('src-3')[1]).not.toBe(sapPullLockKey('src-4')[1]);
  });

  it('(e) returns both keys inside the int32 range Postgres requires', () => {
    for (let i = 0; i < 200; i++) {
      const [namespace, key] = sapPullLockKey(`source-${i}`);
      for (const value of [namespace, key]) {
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(INT32_MIN);
        expect(value).toBeLessThanOrEqual(INT32_MAX);
      }
    }
  });
});
