// interfaces
export {
  FieldSchema,
  FieldSchemaRelation,
  FieldSchemaScalar,
  TypeHandler,
  TypeHandlerOptions,
} from './shared/type-handler.types.js';

// decorators and functions
export { ApplySchema, ApplySchemaOptions } from './decorators/apply-schema.decorator.js';
export { Format } from './decorators/format.decorator.js';
export { Sanitize, SanitizeOptions } from './decorators/sanitize.decorator.js';
export { formatRecord } from './functions/format-record.functions.js';
export {
  SANITIZE_OPERATION,
  SanitizeOperation,
  sanitizeRecord,
} from './functions/sanitize-record.function.js';

// masked-property query guard (guard-masked-properties-in-query-dsl)
export {
  MaskedPropertyQueryExemption,
  UnsafeAllowMaskedPropertyQueryOptions,
  exemptionCovers,
  unsafeAllowMaskedPropertyQuery,
} from './masked-properties/masked-property-exemption.js';
export {
  MaskedPropertyQueryError,
  MaskedPropertyQueryErrorParams,
} from './masked-properties/masked-property-query.error.js';
export { assertNoMaskedPropertyReferences } from './masked-properties/masked-property-query.guard.js';
// `getRegisteredAggregateNames` is deliberately NOT re-exported: its only consumers are this
// package's own specs (asserting `DrizzleConfigModule.forRoot()` populated the registry), and a
// published surface with no production consumer is a maintenance promise nobody asked for.
export {
  MASKED_PROPERTY_TYPES,
  MaskedPropertyType,
  getRegisteredSchema,
  // Exported alongside the LIST: without it, every out-of-package consumer that needs to ask
  // "is this type masked?" hand-rolls the same predicate with its own cast, so the list is
  // single-sourced while the test that reads it is written three times over.
  isMaskedPropertyType,
  registerMaskedPropertySchemas,
} from './masked-properties/masked-property-registry.js';

// type → handler map
export { typeHandlers } from './shared/type-handler.mapper.js';

// individual handlers (for custom overrides or testing)
export { ArrayTypeHandler } from './handlers/array.type-handler.js';
export { BigintTypeHandler } from './handlers/bigint.type-handler.js';
export { BlobTypeHandler } from './handlers/blob.type-handler.js';
export { BooleanTypeHandler } from './handlers/boolean.type-handler.js';
export { CharTypeHandler } from './handlers/char.type-handler.js';
export { DateTypeHandler } from './handlers/date.type-handler.js';
export { DateTimeTypeHandler } from './handlers/datetime.type-handler.js';
export { DecimalTypeHandler } from './handlers/decimal.type-handler.js';
export { EncryptedTypeHandler } from './handlers/encrypted.type-handler.js';
export { EnumTypeHandler } from './handlers/enum.type-handler.js';
export { FloatTypeHandler } from './handlers/float.type-handler.js';
export { IdTypeHandler } from './handlers/id.type-handler.js';
export { IntTypeHandler } from './handlers/int.type-handler.js';
export { JsonTypeHandler, JsonbTypeHandler } from './handlers/json.type-handler.js';
export { PasswordTypeHandler } from './handlers/password.type-handler.js';
export { SecretTypeHandler } from './handlers/secret.type-handler.js';
export { SmallintTypeHandler } from './handlers/smallint.type-handler.js';
export { TextTypeHandler } from './handlers/text.type-handler.js';
export { TimestampTypeHandler } from './handlers/timestamp.type-handler.js';
export { VarcharTypeHandler } from './handlers/varchar.type-handler.js';
