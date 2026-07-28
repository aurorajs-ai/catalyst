import { TypeHandler } from '../shared/type-handler.types';
/**
 * `secret`: a masked-on-read varchar. Stored and validated exactly like `varchar`,
 * persisted VERBATIM (no sanitize transform — a two-way secret such as a Base32 TOTP
 * seed must survive intact for RFC 6238 HMAC verification), and never returned on
 * read (`format` unconditionally drops it, identical to `password`).
 */
export declare const SecretTypeHandler: TypeHandler;
//# sourceMappingURL=secret.type-handler.d.ts.map