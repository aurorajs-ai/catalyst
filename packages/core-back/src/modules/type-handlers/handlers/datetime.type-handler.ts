import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

/**
 * Matches a date-time string whose date is followed by a time component
 * (`T` or a space separator, then `HH:MM`). A date-only string (`YYYY-MM-DD`)
 * has no time component and never matches this.
 */
const HAS_TIME_COMPONENT = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;

/**
 * Matches a trailing zone designator: `Z`, or a numeric UTC offset with an
 * hour pair and an optional minute pair, colon-separated or not
 * (`+00`, `+0200`, `+02:00`, `-0530`).
 */
const HAS_ZONE_DESIGNATOR = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/;

/**
 * True when `value` carries a time component but no zone designator — the
 * one shape `new Date(...)` reads in the PROCESS's own timezone instead of
 * the caller's, per the ECMAScript spec. Shared by `validate()` (rejects it)
 * and `sanitize()` (returns it untouched) so the rule is declared once.
 */
function isMissingTimezoneDesignator(value: string): boolean {
  return HAS_TIME_COMPONENT.test(value) && !HAS_ZONE_DESIGNATOR.test(value);
}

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
 *
 * **A string with a time component must carry a zone designator.** The handler
 * never guesses a zone: the caller sends an explicit offset (`Z`, `+02:00`,
 * `-0530`, `+00`) or omits the time component entirely — the ECMAScript spec
 * parses the padded `YYYY-MM-DD` form as UTC, so that one shape carries no
 * ambiguity to reject. The predicate matches the padded ISO shapes only, and
 * `Date.parse` accepts more than that: an unpadded, US-order or expanded-year
 * value (`2026-9-7`, `09/17/2026 18:33:17`, `+002026-09-17T18:33:17`) carries
 * no zone, is read in the server's own timezone, and this handler does not
 * catch it. Nothing in this system emits those shapes.
 * `validate()` rejects a zone-less time component; `sanitize()` shares the
 * same predicate and returns that same value untouched — `sanitizeRecord`
 * calls `sanitize()` on a value even after `validate()` already flagged it, so
 * a shape one function rejects must never be silently corrected by the other.
 */
export const DateTimeTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string') return;

    if (isNaN(Date.parse(value))) {
      throw new Error(`${options?.fieldName ?? 'Field'}: "${value}" is not a valid dateTime`);
    }

    if (isMissingTimezoneDesignator(value)) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: "${value}" has a time component but no timezone designator. ` +
          'Accepted forms: a zone-suffixed datetime (Z, +02:00, -0530, +00) or a date-only value with no time component (YYYY-MM-DD).',
      );
    }
  },

  /**
   * Sanitize: normalize to a UTC ISO datetime string before persisting. A
   * value `validate()` rejects — non-parseable, or a time component with no
   * zone designator — is returned untouched.
   */
  sanitize(value: unknown): unknown {
    if (value === null || value === undefined) return value;

    if (typeof value === 'string') {
      if (isNaN(Date.parse(value)) || isMissingTimezoneDesignator(value)) return value;
      return new Date(value).toISOString();
    }

    if (value instanceof Date) {
      if (isNaN(value.getTime())) return value;
      return value.toISOString();
    }

    return value;
  },
};
