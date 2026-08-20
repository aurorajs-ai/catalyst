import { TypeHandler } from '../shared/type-handler.types';
/**
 * Handler for the `timestamp` Aurora type: a numeric Unix epoch, which carries
 * no timezone by construction.
 *
 * **The server applies no timezone to a date field.** This handler declares NO
 * `format()`. The retired one was a copy of the `dateTime` handler's —
 * `toLocaleString('en-US', { timeZone })` — and was already inert here, because
 * its `string | Date` branch never sees a number. It is gone so it cannot wake
 * up if a caller ever passes a string.
 */
export declare const TimestampTypeHandler: TypeHandler;
//# sourceMappingURL=timestamp.type-handler.d.ts.map