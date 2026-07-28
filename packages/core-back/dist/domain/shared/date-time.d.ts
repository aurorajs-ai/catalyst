import dayjs from 'dayjs';
/**
 * Utility class for date and time operations using dayjs.
 *
 * Provides timestamp validation and generation in `YYYY-MM-DD HH:mm:ss` format.
 */
export declare class DateTime {
    /** Regular expression that matches timestamps in `YYYY-MM-DD HH:mm:ss` format. */
    static TIMESTAMP_REGEX: RegExp;
    /**
     * Determines whether the provided value is a string that matches the expected timestamp format.
     *
     * @param value - The value to check.
     * @returns `true` if the value is a string and matches the timestamp regular expression; otherwise, `false`.
     */
    static isTimestamp(value: unknown): boolean;
    /**
     * Returns the current date and time as a dayjs instance.
     *
     * @returns A dayjs object representing the current moment.
     */
    static now(): dayjs.Dayjs;
    /**
     * Returns the current date and time as a formatted timestamp string.
     *
     * @returns The current timestamp in `YYYY-MM-DD H:mm:ss` format.
     */
    static nowTimestamp(): string;
    /**
     * Returns the current date as a formatted date string.
     *
     * @returns The current date in `YYYY-MM-DD` format.
     */
    static nowDate(): string;
    /**
     * Parses a date string according to the specified format and returns a dayjs instance.
     *
     * @param date - The date string to parse.
     * @param format - The format pattern to use for parsing. Defaults to `'YYYY-MM-DD H:mm:ss'`.
     * @param strict - Whether to use strict parsing. Defaults to `false`.
     * @returns A dayjs object representing the parsed date.
     */
    static dateFromFormat(date: string, format?: string, strict?: boolean): dayjs.Dayjs;
}
//# sourceMappingURL=date-time.d.ts.map