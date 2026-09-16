"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DateTypeHandler = void 0;
const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
function isCalendarDay(value) {
    const match = DATE_REGEX.exec(value);
    if (!match)
        return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    // Postgres `date` starts at year 1; there is no year 0 in the Gregorian calendar.
    if (year < 1 || month < 1 || month > 12 || day < 1)
        return false;
    const isLeapFebruary = month === 2 && isLeapYear(year);
    const daysInMonth = isLeapFebruary ? 29 : DAYS_IN_MONTH[month - 1];
    return day <= daysInMonth;
}
/**
 * `date` is a calendar day (`YYYY-MM-DD`, Postgres `date`): it has no time and
 * no timezone. `validate` checks the day exists by arithmetic, never with
 * `Date`: `Date.parse` rolls a non-existent day over (`2026-02-30` becomes
 * March 2) and a `Date` is a UTC instant that can shift the day. There is no
 * `sanitize` — a valid value is persisted exactly as written.
 */
exports.DateTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string' || !isCalendarDay(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: "${String(value)}" is not a valid date (expected YYYY-MM-DD)`);
        }
    },
};
//# sourceMappingURL=date.type-handler.js.map