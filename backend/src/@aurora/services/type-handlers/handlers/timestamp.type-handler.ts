import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

export const TimestampTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value === 'string' && isNaN(Date.parse(value))) {
      throw new Error(`${options?.fieldName ?? 'Field'}: "${value}" is not a valid timestamp`);
    }
  },

  /**
   * Sanitize: normalize to UTC ISO string before persisting.
   */
  sanitize(value: unknown): unknown {
    if (value === null || value === undefined) return value;

    if (typeof value === 'string' || value instanceof Date) {
      const date = new Date(value as string | number);
      if (isNaN(date.getTime())) return value;
      return date.toISOString();
    }

    return value;
  },

  /**
   * Format: apply timezone when returning data to the consumer.
   */
  format(value: unknown, options?: TypeHandlerOptions): unknown {
    if (value === null || value === undefined) return value;
    if (!options?.timezone) return value;

    if (typeof value === 'string' || value instanceof Date) {
      const date = new Date(value as string | number);
      if (isNaN(date.getTime())) return value;
      return date.toLocaleString('en-US', { timeZone: options.timezone });
    }

    return value;
  },
};
