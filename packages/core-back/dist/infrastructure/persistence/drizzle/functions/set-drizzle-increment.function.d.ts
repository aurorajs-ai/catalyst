import { LiteralObject } from '../../../../domain/types';
import { DrizzleTableLike } from '../drizzle.criteria';
/**
 * Drizzle successor of `setSequelizeIncrementFunction`: every numeric value in
 * the payload becomes a SQL increment expression over its column
 * (`"column" + value`), so `updateAndIncrement` adds to the current value
 * instead of overwriting it. Non-numeric values pass through untouched.
 */
export declare const setDrizzleIncrementFunction: (table: DrizzleTableLike, payload: LiteralObject) => LiteralObject;
//# sourceMappingURL=set-drizzle-increment.function.d.ts.map