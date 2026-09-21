import { Crypt } from '../../../domain/shared/crypt.js';
import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

/**
 * `encrypted`: a masked-on-read varchar-shaped value stored as ciphertext under the framework's
 * RSA key pair. `validate` mirrors `secret` — every length check applies to the PLAINTEXT, because
 * `sanitizeRecord` runs it before `sanitize`. Unlike `secret` (verbatim, no sanitize transform),
 * this type IS recoverable: server-side code reads the ciphertext through the repository and calls
 * `Crypt.decryptWithAuroraPrivateKey` directly — there is no decrypting read path in this handler,
 * `format` never returns anything but `undefined`, identical to `secret` and `password`.
 */
export const EncryptedTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
    }

    if (options?.maxLength && value.length > options.maxLength) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: max length is ${options.maxLength}, got ${value.length}`,
      );
    }

    const minLength = options?.rules?.minLength as number | undefined;
    if (minLength !== undefined && value.length < minLength) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: min length is ${minLength}, got ${value.length}`,
      );
    }
  },

  sanitize(value: unknown): unknown {
    // Absent keys never reach here (sanitizeRecord skips them) and a nullable ''
    // is normalized to null upstream — sanitize does not re-check either; it
    // only has to decide what to do with what it is actually given.
    if (typeof value !== 'string') return value;
    return Crypt.encryptWithAuroraPublicKey(value);
  },

  format(): unknown {
    // never return encrypted values — recovery is a deliberate, out-of-band,
    // server-side concern (Crypt.decryptWithAuroraPrivateKey), not this pipeline's job
    return undefined;
  },
};
