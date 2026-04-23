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
