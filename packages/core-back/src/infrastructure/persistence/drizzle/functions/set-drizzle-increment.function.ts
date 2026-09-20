import { sql } from 'drizzle-orm';
import { LiteralObject } from '../../../../domain/types/index.js';
import { DrizzleTableLike } from '../drizzle.criteria.js';

/**
 * Drizzle successor of `setSequelizeIncrementFunction`: every numeric value in
 * the payload becomes a SQL increment expression over its column
 * (`"column" + value`), so `updateAndIncrement` adds to the current value
 * instead of overwriting it. Non-numeric values pass through untouched.
 */
export const setDrizzleIncrementFunction = (
  table: DrizzleTableLike,
  payload: LiteralObject,
): LiteralObject => {
  const columns = table as Record<string, unknown>;

  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === 'number' && columns[key] !== undefined) {
      payload[key] = sql`${columns[key] as never} + ${value}`;
    }
  }

  return payload;
};
