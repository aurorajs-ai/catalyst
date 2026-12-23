import { timingSafeEqual } from 'node:crypto';

/** Constant-time: the identity key is what a forged request would have to guess. */
export function isSameIdentityKey(presented: string, key: string): boolean {
  const received = Buffer.from(presented);
  const expected = Buffer.from(key);
  return received.length === expected.length && timingSafeEqual(received, expected);
}
