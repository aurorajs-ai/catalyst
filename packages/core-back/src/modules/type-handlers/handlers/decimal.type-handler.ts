import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

// Plain Postgres `numeric` text: optional sign, digits, optional fraction — no exponent, no
// whitespace, no empty string. Narrower than `Number()` on purpose: `Number('')` and `Number(' ')` are 0 (a silent default the contract forbids), and
// `Number('0x1A')` / `Number('1e3')` accept notations Postgres never emits for `numeric`.
const NUMERIC_TEXT_REGEX = /^-?\d+(\.\d+)?$/;

// A plain `Error`, not a `BadRequestException`: a stored value that cannot be read as a number is
// a server-side data problem, not a client input error.
function buildFormatRejectionMessage(fieldName: string | undefined, value: unknown): string {
  return `${fieldName ?? 'Field'}: expected a numeric value, got ${JSON.stringify(value)}`;
}

/**
 * A `decimal` is a `number` on read and on write. Postgres returns a `numeric` column as text
 * (`"21.00"`), so `format` converts it back to the `number` that `validate` requires. A `number`
 * round-trips at most 15 significant digits, and the CLI rejects a higher declared precision.
 */
export const DecimalTypeHandler: TypeHandler = {
  format(value: unknown, options?: TypeHandlerOptions): unknown {
    if (value === null || value === undefined) return value;

    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        throw new Error(buildFormatRejectionMessage(options?.fieldName, value));
      }
      return value;
    }

    if (typeof value === 'string' && NUMERIC_TEXT_REGEX.test(value)) {
      return Number(value);
    }

    throw new Error(buildFormatRejectionMessage(options?.fieldName, value));
  },

  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'number' || isNaN(value)) {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected number, got ${typeof value}`);
    }

    if (options?.decimals) {
      const [precision, scale] = options.decimals;
      const parts = value.toString().split('.');
      const integerDigits = parts[0].replace('-', '').length;
      const decimalDigits = parts[1]?.length ?? 0;

      if (integerDigits + decimalDigits > precision) {
        throw new Error(
          `${options?.fieldName ?? 'Field'}: exceeds precision of ${precision} digits`,
        );
      }

      if (decimalDigits > scale) {
        throw new Error(
          `${options?.fieldName ?? 'Field'}: exceeds scale of ${scale} decimal places`,
        );
      }
    }
  },
};
