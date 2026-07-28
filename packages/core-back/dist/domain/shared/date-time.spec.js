"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const date_time_1 = require("./date-time");
describe('DateTime', () => {
    describe('TIMESTAMP_REGEX', () => {
        it('should match a valid timestamp', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-01-15 09:30:00')).toBe(true);
        });
        it('should match midnight', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-12-31 00:00:00')).toBe(true);
        });
        it('should match end of day', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-12-31 23:59:59')).toBe(true);
        });
        it('should not match invalid month 00', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-00-15 09:30:00')).toBe(false);
        });
        it('should not match invalid month 13', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-13-15 09:30:00')).toBe(false);
        });
        it('should not match invalid day 00', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-01-00 09:30:00')).toBe(false);
        });
        it('should not match invalid day 32', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-01-32 09:30:00')).toBe(false);
        });
        it('should not match invalid hour 24', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-01-15 24:00:00')).toBe(false);
        });
        it('should not match invalid minute 60', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-01-15 09:60:00')).toBe(false);
        });
        it('should not match invalid second 60', () => {
            expect(date_time_1.DateTime.TIMESTAMP_REGEX.test('2024-01-15 09:30:60')).toBe(false);
        });
    });
    describe('isTimestamp', () => {
        it('should return true for a valid timestamp string', () => {
            expect(date_time_1.DateTime.isTimestamp('2024-06-15 14:30:00')).toBe(true);
        });
        it('should return false for an invalid timestamp string', () => {
            expect(date_time_1.DateTime.isTimestamp('not-a-timestamp')).toBe(false);
        });
        it('should return false for a number', () => {
            expect(date_time_1.DateTime.isTimestamp(123456)).toBe(false);
        });
        it('should return false for null', () => {
            expect(date_time_1.DateTime.isTimestamp(null)).toBe(false);
        });
        it('should return false for undefined', () => {
            expect(date_time_1.DateTime.isTimestamp(undefined)).toBe(false);
        });
        it('should return false for an object', () => {
            expect(date_time_1.DateTime.isTimestamp({})).toBe(false);
        });
        it('should return false for a boolean', () => {
            expect(date_time_1.DateTime.isTimestamp(true)).toBe(false);
        });
        it('should return false for a date-only string', () => {
            expect(date_time_1.DateTime.isTimestamp('2024-06-15')).toBe(false);
        });
        it('should return true for a timestamp embedded in a longer string', () => {
            expect(date_time_1.DateTime.isTimestamp('created at 2024-06-15 14:30:00 UTC')).toBe(true);
        });
    });
    describe('now', () => {
        it('should return a dayjs instance', () => {
            const result = date_time_1.DateTime.now();
            expect(result).toBeDefined();
            expect(typeof result.format).toBe('function');
            expect(typeof result.year).toBe('function');
        });
        it('should return the current date and time', () => {
            const before = Date.now();
            const result = date_time_1.DateTime.now();
            const after = Date.now();
            const resultMs = result.valueOf();
            expect(resultMs).toBeGreaterThanOrEqual(before);
            expect(resultMs).toBeLessThanOrEqual(after);
        });
        it('should return a different instance on each call', () => {
            const a = date_time_1.DateTime.now();
            const b = date_time_1.DateTime.now();
            expect(a).not.toBe(b);
        });
    });
    describe('nowTimestamp', () => {
        it('should return a string', () => {
            expect(typeof date_time_1.DateTime.nowTimestamp()).toBe('string');
        });
        it('should return a string matching YYYY-MM-DD H:mm:ss format', () => {
            const result = date_time_1.DateTime.nowTimestamp();
            expect(result).toMatch(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]) \d{1,2}:\d{2}:\d{2}$/);
        });
        it('should contain the current date', () => {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const result = date_time_1.DateTime.nowTimestamp();
            expect(result).toContain(`${year}-${month}-${day}`);
        });
    });
    describe('dateFromFormat', () => {
        it('should return a dayjs instance', () => {
            const result = date_time_1.DateTime.dateFromFormat('2024-06-15 14:30:00');
            expect(result).toBeDefined();
            expect(typeof result.format).toBe('function');
        });
        it('should parse a date string with the default format', () => {
            const result = date_time_1.DateTime.dateFromFormat('2024-06-15 9:30:00');
            expect(result.year()).toBe(2024);
            expect(result.month()).toBe(5); // 0-indexed
            expect(result.date()).toBe(15);
            expect(result.hour()).toBe(9);
            expect(result.minute()).toBe(30);
            expect(result.second()).toBe(0);
        });
        it('should parse an ISO date-only string', () => {
            const result = date_time_1.DateTime.dateFromFormat('2024-03-01', 'YYYY-MM-DD');
            expect(result.year()).toBe(2024);
            expect(result.month()).toBe(2);
            expect(result.date()).toBe(1);
        });
        it('should return an invalid dayjs instance for a mismatched format', () => {
            const result = date_time_1.DateTime.dateFromFormat('not-a-date', 'YYYY-MM-DD');
            expect(result.isValid()).toBe(false);
        });
    });
    describe('nowDate', () => {
        it('should return a string', () => {
            expect(typeof date_time_1.DateTime.nowDate()).toBe('string');
        });
        it('should return a string matching YYYY-MM-DD format', () => {
            const result = date_time_1.DateTime.nowDate();
            expect(result).toMatch(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
        });
        it('should return today date', () => {
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            expect(date_time_1.DateTime.nowDate()).toBe(`${year}-${month}-${day}`);
        });
    });
});
//# sourceMappingURL=date-time.spec.js.map