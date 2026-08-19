/**
 * Contract for type-specific data handlers.
 * Each handler defines how to validate, sanitize (on input),
 * and format (on output) values for a specific Aurora data type.
 */
export interface TypeHandler {
  /**
   * Validates that the value conforms to the type constraints.
   * Throws if invalid, returns silently if valid.
   */
  validate?(value: unknown, options?: TypeHandlerOptions): void;

  /**
   * Transforms the value before persisting (input direction).
   * Examples: trim strings, remove timezone, encrypt passwords.
   */
  sanitize?(value: unknown, options?: TypeHandlerOptions): unknown;

  /**
   * Transforms the value when reading from the database (output direction).
   * Examples: add timezone, mask sensitive data.
   */
  format?(value: unknown, options?: TypeHandlerOptions): unknown;
}

export interface TypeHandlerOptions {
  /** Field name (or dot-path for nested entries) being processed, for error messages */
  fieldName?: string;
  /** Max length constraint from schema */
  maxLength?: number;
  /** Timezone string for timestamp operations */
  timezone?: string;
  /** Whether the field is nullable */
  nullable?: boolean;
  /** Enum options for enum types */
  enumOptions?: string[];
  /** Decimal precision [total, scale] */
  decimals?: [number, number];
  /** Additional schema-level rules */
  rules?: Record<string, unknown>;
}

/**
 * Scalar schema entry: processed by a type handler from the `typeHandlers` registry.
 * Maps directly to aggregateProperties in *.aurora.yaml.
 */
export interface FieldSchemaScalar {
  name: string;
  type: string;
  nullable?: boolean;
  maxLength?: number;
  enumOptions?: string[];
  decimals?: [number, number];
  rules?: Record<string, unknown>;
  /**
   * Declares the property as non-instantiable and non-modifiable by any
   * client (non-editable-field-codegen). OPTIONAL and ADDITIVE: its absence
   * is exactly today's behavior, so every schema already emitted stays
   * valid. Only `sanitizeRecord` (the WRITE direction) consumes this flag —
   * `formatRecordInPlace` (the READ direction) never gains a `readonly`
   * branch, so a readonly property stays fully readable. A `relation` entry
   * never carries this flag; relationship membership is governed by its own
   * write-key sibling entry and `rules`.
   */
  readonly?: boolean;
}

/**
 * Relation schema entry: triggers recursion over a target schema resolved via a thunk.
 * The pipeline does NOT look up `typeHandlers['relation']` — this is a control-flow trigger.
 */
export interface FieldSchemaRelation {
  name: string;
  type: 'relation';
  cardinality: 'one' | 'many';
  target: () => FieldSchema[];
}

/**
 * Schema definition for a single field.
 * Discriminated by `type`: anything other than `'relation'` is scalar.
 */
export type FieldSchema = FieldSchemaScalar | FieldSchemaRelation;

/**
 * Type guard: narrows a FieldSchema to its relation variant.
 * Needed because `FieldSchemaScalar.type` is `string`, which syntactically
 * overlaps with the `'relation'` literal and prevents TS from narrowing
 * on `field.type === 'relation'` alone.
 */
export function isFieldSchemaRelation(field: FieldSchema): field is FieldSchemaRelation {
  return field.type === 'relation';
}

/**
 * Structured validation error (enforce-required-many-to-many-relationships, design.md D3):
 * thrown by a type handler when it needs to transport an i18n `translationKey` alongside
 * the plain-string `message` the other 15 handlers throw. `sanitizeRecord`'s `errorSink`
 * preserves this shape as-is (not flattened to a string) next to plain-string errors from
 * every other handler — additive, backward compatible.
 */
export interface StructuredHandlerError {
  message: string;
  translation: string;
}

/**
 * Type guard: distinguishes a `StructuredHandlerError` from a plain `Error` (or any other
 * thrown value) so `sanitizeRecord`'s catch block can preserve it instead of collapsing it
 * to `error.message`.
 */
export function isStructuredHandlerError(error: unknown): error is StructuredHandlerError {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as Record<string, unknown>).message === 'string' &&
    typeof (error as Record<string, unknown>).translation === 'string'
  );
}

/**
 * Builds the fail-fast message for a field whose declared `type` has no entry in
 * `typeHandlers` (retire-encrypted-type-and-fail-fast-unknown-types). Shared by
 * `sanitizeRecord` and `formatRecordInPlace` so the wording never drifts between
 * the two call sites. Mirrors the `${fieldName}: ...` shape every handler already
 * uses for its own validation errors.
 */
export function buildUnregisteredTypeErrorMessage(
  fieldName: string,
  type: string,
  registeredTypes: string[],
): string {
  return `${fieldName}: no type handler registered for type "${type}". Registered types: ${registeredTypes.join(', ')}.`;
}

/**
 * Builds the rejection message for a `readonly: true` entry PRESENT in a
 * write payload (non-editable-field-codegen). Sibling of
 * `buildUnregisteredTypeErrorMessage` — sharing this module keeps the
 * pipeline's own error wording from drifting between call sites. Mirrors the
 * `${fieldName}: ...` shape every type handler already uses for its own
 * validation errors, including the dot-path (with array index for
 * `cardinality: 'many'`) `sanitizeRecord` threads through `pathPrefix`.
 */
export function buildReadonlyFieldRejectedMessage(fieldName: string): string {
  return `${fieldName}: property is readonly and cannot be written by a client.`;
}
