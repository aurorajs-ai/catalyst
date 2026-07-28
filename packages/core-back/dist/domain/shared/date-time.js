"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DateTime = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const advancedFormat_1 = __importDefault(require("dayjs/plugin/advancedFormat"));
const timezone_1 = __importDefault(require("dayjs/plugin/timezone"));
const utc_1 = __importDefault(require("dayjs/plugin/utc"));
dayjs_1.default.extend(utc_1.default);
dayjs_1.default.extend(timezone_1.default);
dayjs_1.default.extend(advancedFormat_1.default);
/**
 * Utility class for date and time operations using dayjs.
 *
 * Provides timestamp validation and generation in `YYYY-MM-DD HH:mm:ss` format.
 */
class DateTime {
    /**
     * Determines whether the provided value is a string that matches the expected timestamp format.
     *
     * @param value - The value to check.
     * @returns `true` if the value is a string and matches the timestamp regular expression; otherwise, `false`.
     */
    static isTimestamp(value) {
        return typeof value === 'string' && DateTime.TIMESTAMP_REGEX.test(value);
    }
    /**
     * Returns the current date and time as a dayjs instance.
     *
     * @returns A dayjs object representing the current moment.
     */
    static now() {
        return (0, dayjs_1.default)();
    }
    /**
     * Returns the current date and time as a formatted timestamp string.
     *
     * @returns The current timestamp in `YYYY-MM-DD H:mm:ss` format.
     */
    static nowTimestamp() {
        return (0, dayjs_1.default)().format('YYYY-MM-DD H:mm:ss');
    }
    /**
     * Returns the current date as a formatted date string.
     *
     * @returns The current date in `YYYY-MM-DD` format.
     */
    static nowDate() {
        return (0, dayjs_1.default)().format('YYYY-MM-DD');
    }
    /**
     * Parses a date string according to the specified format and returns a dayjs instance.
     *
     * @param date - The date string to parse.
     * @param format - The format pattern to use for parsing. Defaults to `'YYYY-MM-DD H:mm:ss'`.
     * @param strict - Whether to use strict parsing. Defaults to `false`.
     * @returns A dayjs object representing the parsed date.
     */
    static dateFromFormat(date, format = 'YYYY-MM-DD H:mm:ss', strict = false) {
        return (0, dayjs_1.default)(date, format, strict);
    }
}
exports.DateTime = DateTime;
/** Regular expression that matches timestamps in `YYYY-MM-DD HH:mm:ss` format. */
DateTime.TIMESTAMP_REGEX = /[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1]) (2[0-3]|[01][0-9]):[0-5][0-9]:[0-5][0-9]/;
//# sourceMappingURL=date-time.js.map