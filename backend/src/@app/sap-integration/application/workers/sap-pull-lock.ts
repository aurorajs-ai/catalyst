import { createHash } from 'node:crypto';

/**
 * First key of the two-int4 advisory-lock form for every pull source. Postgres keeps the
 * single-bigint and the two-int4 key spaces apart, so no other lock in the app can collide
 * with it whatever its literal. 0x53415050 = "SAPP".
 */
export const SAP_PULL_LOCK_NAMESPACE = 0x53415050;

/**
 * Lock key pair for `pg_try_advisory_lock(int4, int4)` of one source. The second key derives
 * from the source id, so renaming a business object does not move its lock.
 */
export function sapPullLockKey(sourceId: string): [namespace: number, source: number] {
  const digest = createHash('sha256').update(sourceId).digest();
  return [SAP_PULL_LOCK_NAMESPACE, digest.readInt32BE(0)];
}
