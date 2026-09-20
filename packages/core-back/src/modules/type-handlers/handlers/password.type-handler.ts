import * as bcrypt from 'bcrypt';
import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

const SALT_ROUNDS = 10;

export const PasswordTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
    }

    const minLength = (options?.rules?.minLength as number) ?? 8;
    if (value.length < minLength) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: password must be at least ${minLength} characters`,
      );
    }
  },

  sanitize(value: unknown): unknown {
    if (typeof value !== 'string' || value.length === 0) return value;
    return bcrypt.hashSync(value, SALT_ROUNDS);
  },

  format(): unknown {
    // never return password values
    return undefined;
  },
};
