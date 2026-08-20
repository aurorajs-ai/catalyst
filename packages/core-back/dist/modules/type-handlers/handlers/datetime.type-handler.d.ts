import { TypeHandler } from '../shared/type-handler.types';
/**
 * Handler for the `dateTime` Aurora type: a full ISO 8601 datetime exchanged and
 * persisted as a string (e.g. "2026-06-16T10:30:00.000Z").
 *
 * `dateTime` carries the ISO-string semantics that `timestamp` used before its
 * numeric-epoch re-model: `dateTime` is now the string datetime type, while
 * `timestamp` denotes a numeric Unix epoch. The two are intentionally distinct
 * handlers so the numeric `timestamp` handler can evolve without affecting
 * `dateTime`.
 *
 * **The server applies no timezone to a date field.** Values are stored in UTC
 * and handed to the consumer exactly as stored; converting an instant for
 * display belongs to the consumer, which knows the viewer's zone. This handler
 * therefore declares NO `format()`.
 *
 * The retired `format()` returned `toLocaleString('en-US', { timeZone })` — a
 * localized presentation string rather than a corrected instant. `sanitize()`
 * reversed it with `new Date()`, which reads a zone-less string in the SERVER's
 * timezone, so a value read and re-saved unchanged drifted by the server's own
 * offset (0h from Madrid, +2h from UTC, +6h from New York) and accumulated on
 * every save.
 */
export declare const DateTimeTypeHandler: TypeHandler;
//# sourceMappingURL=datetime.type-handler.d.ts.map