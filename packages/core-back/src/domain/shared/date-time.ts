import dayjs from 'dayjs';
// dayjs ships no `exports` map, so `nodenext` needs each plugin's real file extension.
import advancedFormat from 'dayjs/plugin/advancedFormat.js';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(advancedFormat);

/**
 * Utility class for date and time operations using dayjs.
 *
 * Provides timestamp validation and generation in `YYYY-MM-DD HH:mm:ss` format.
 */
export class DateTime {
  /** Regular expression that matches timestamps in `YYYY-MM-DD HH:mm:ss` format. */
  static TIMESTAMP_REGEX =
    /[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1]) (2[0-3]|[01][0-9]):[0-5][0-9]:[0-5][0-9]/;

  /**
   * Determines whether the provided value is a string that matches the expected timestamp format.
   *
   * @param value - The value to check.
   * @returns `true` if the value is a string and matches the timestamp regular expression; otherwise, `false`.
   */
  static isTimestamp(value: unknown): boolean {
    return typeof value === 'string' && DateTime.TIMESTAMP_REGEX.test(value);
  }

  /**
   * Returns the current date and time as a dayjs instance.
   *
   * @returns A dayjs object representing the current moment.
   */
  static now(): dayjs.Dayjs {
    return dayjs();
  }

  /**
   * Returns the current date and time as a formatted timestamp string.
   *
   * @returns The current timestamp in `YYYY-MM-DD H:mm:ss` format.
   */
  static nowTimestamp(): string {
    return dayjs().format('YYYY-MM-DD H:mm:ss');
  }

  /**
   * Returns the current date as a formatted date string.
   *
   * @returns The current date in `YYYY-MM-DD` format.
   */
  static nowDate(): string {
    return dayjs().format('YYYY-MM-DD');
  }

  /**
   * Parses a date string according to the specified format and returns a dayjs instance.
   *
   * @param date - The date string to parse.
   * @param format - The format pattern to use for parsing. Defaults to `'YYYY-MM-DD H:mm:ss'`.
   * @param strict - Whether to use strict parsing. Defaults to `false`.
   * @returns A dayjs object representing the parsed date.
   */
  static dateFromFormat(
    date: string,
    format: string = 'YYYY-MM-DD H:mm:ss',
    strict: boolean = false,
  ): dayjs.Dayjs {
    return dayjs(date, format, strict);
  }
}
