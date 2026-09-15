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
   * `formatRecordInPlace` (the READ direction) never gains a `readOnly`
   * branch, so a read-only property stays fully readable. A `relation` entry
   * never carries this flag; relationship membership is governed by its own
   * write-key sibling entry and `rules`.
   *
   * Canonical spelling (add-create-only-property-semantics). The effective
   * value is the canonical key when only it is present, the deprecated key
   * when only it is present, and the STRICTER value (true wins) when both
   * are declared — see the deprecated alias below.
   */
  readOnly?: boolean;
  /**
   * @deprecated Use `readOnly` instead. Kept for the compatibility window
   * (add-create-only-property-semantics, design D8): a project that upgrades
   * `@aurorajs.dev/core-back` without regenerating still carries this key in
   * its `*.field-schema.ts`, and `sanitizeRecord` must keep reading it or the
   * write guard would stop firing with no error. Removed in the next MAJOR
   * of this package (3.0.0).
   */
  readonly?: boolean;
  /**
   * Declares the property as instantiable by the client ONLY at creation:
   * writable on a create, rejected on an update (add-create-only-property-
   * semantics). OPTIONAL and ADDITIVE: its absence is exactly today's
   * behavior. Mutually exclusive with `readOnly`/`readonly` on the same
   * entry — the loader rejects the combination before generating anything,
   * and the runtime treats a hand-authored conflict as the stricter
   * `readOnly`. A `relation` entry never carries this flag.
   *
   * ASYMMETRY with `readOnly` (measured, and since closed at the decorator
   * surface — mandatory-schema-decorator-operation): `readOnly` was always
   * enforced by `sanitizeRecord` regardless of which `@ApplySchema`/
   * `@Sanitize` decorator FORM the handler used, because `readOnly`'s check
   * does not depend on `operation` at all. `createOnly`'s operation-
   * awareness, by contrast, depended entirely on the object form actually
   * being present with `operation: 'update'` — and the array form
   * `@ApplySchema(schema)` used to exist as an alternative that carried no
   * `operation` at all, silently defaulting to `'create'` and ACCEPTING the
   * frozen key on an update.
   *
   * That alternative is gone: `@ApplySchema`/`@Sanitize` now accept ONLY the
   * options object, and `operation` is a REQUIRED property on it — a call
   * that omits it does not compile. The CLI's five write-handler templates
   * declare it unconditionally, not only when the aggregate happens to
   * declare a `createOnly` property, so every GENERATED write handler now
   * carries the same operation-awareness `readOnly` always had, and
   * `sanitizeRecord`'s relation recursion propagates the SAME declared
   * `operation` into every nested aggregate, so a `createOnly` property
   * reached through a relation is enforced identically to one on the root
   * schema. The one surface still exposed is a schema/handler pair that
   * never passed through the generator: a hand-authored, vendored, or
   * un-regenerated `*.field-schema.ts` paired with a hand-written decorator
   * call. Even there, the failure mode changed — that call can no longer
   * silently default to `'create'`; omitting `operation` is now a compile
   * error at the call site, not a runtime gap.
   */
  createOnly?: boolean;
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

/**
 * Builds the rejection message for a `createOnly: true` entry PRESENT in an
 * UPDATE payload (add-create-only-property-semantics). Sibling of
 * `buildReadonlyFieldRejectedMessage` and `buildUnregisteredTypeErrorMessage`
 * — sharing this module keeps the pipeline's own error wording from drifting
 * between call sites. The reason is deliberately distinct from the readonly
 * one: the property IS writable, just not after creation.
 */
export function buildCreateOnlyFieldRejectedMessage(fieldName: string): string {
  return `${fieldName}: property is createOnly and cannot be modified after creation.`;
}
