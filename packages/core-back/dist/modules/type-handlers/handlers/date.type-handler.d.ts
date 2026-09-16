import { TypeHandler } from '../shared/type-handler.types';
/**
 * `date` is a calendar day (`YYYY-MM-DD`, Postgres `date`): it has no time and
 * no timezone. `validate` checks the day exists by arithmetic, never with
 * `Date`: `Date.parse` rolls a non-existent day over (`2026-02-30` becomes
 * March 2) and a `Date` is a UTC instant that can shift the day. There is no
 * `sanitize` — a valid value is persisted exactly as written.
 */
export declare const DateTypeHandler: TypeHandler;
//# sourceMappingURL=date.type-handler.d.ts.map