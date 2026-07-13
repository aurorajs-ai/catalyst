let counter = 0;

// Deterministic BUT RFC-4122-valid (version 4 nibble + variant 8): core-back's IdTypeHandler
// validates ids against /^...-[1-5][0-9a-f]{3}-[89ab].../ — a mock emitting version-0 UUIDs made
// every generated-id write fail @Sanitize in e2e (found by judgment.e2e-spec, V5 decisions).
const next = (): string => '00000000-0000-4000-8000-' + String(++counter).padStart(12, '0');

export const v1 = next;
export const v3 = next;
export const v4 = next;
export const v5 = next;
export const v6 = next;
export const v7 = next;
export const NIL = '00000000-0000-0000-0000-000000000000';
export const validate = (value: string): boolean => /^[0-9a-f-]{36}$/i.test(value);
export const version = (): number => 4;
export const parse = (value: string): Uint8Array => new Uint8Array(16);
export const stringify = (): string => next();

export default { v1, v3, v4, v5, v6, v7, NIL, validate, version, parse, stringify };
