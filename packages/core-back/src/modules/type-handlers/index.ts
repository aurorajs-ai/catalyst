// interfaces
export {
  FieldSchema,
  FieldSchemaRelation,
  FieldSchemaScalar,
  TypeHandler,
  TypeHandlerOptions,
} from './shared/type-handler.types';

// decorators and functions
export { ApplySchema, ApplySchemaOptions } from './decorators/apply-schema.decorator';
export { Format } from './decorators/format.decorator';
export { Sanitize, SanitizeOptions } from './decorators/sanitize.decorator';
export { formatRecord } from './functions/format-record.functions';
export {
  SANITIZE_OPERATION,
  SanitizeOperation,
  sanitizeRecord,
} from './functions/sanitize-record.function';

// masked-property query guard (guard-masked-properties-in-query-dsl)
export {
  MaskedPropertyQueryExemption,
  UnsafeAllowMaskedPropertyQueryOptions,
  exemptionCovers,
  unsafeAllowMaskedPropertyQuery,
} from './masked-properties/masked-property-exemption';
export {
  MaskedPropertyQueryError,
  MaskedPropertyQueryErrorParams,
} from './masked-properties/masked-property-query.error';
export { assertNoMaskedPropertyReferences } from './masked-properties/masked-property-query.guard';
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
} from './masked-properties/masked-property-registry';

// type → handler map
export { typeHandlers } from './shared/type-handler.mapper';

// individual handlers (for custom overrides or testing)
export { ArrayTypeHandler } from './handlers/array.type-handler';
export { BigintTypeHandler } from './handlers/bigint.type-handler';
export { BlobTypeHandler } from './handlers/blob.type-handler';
export { BooleanTypeHandler } from './handlers/boolean.type-handler';
export { CharTypeHandler } from './handlers/char.type-handler';
export { DateTypeHandler } from './handlers/date.type-handler';
export { DateTimeTypeHandler } from './handlers/datetime.type-handler';
export { DecimalTypeHandler } from './handlers/decimal.type-handler';
export { EnumTypeHandler } from './handlers/enum.type-handler';
export { FloatTypeHandler } from './handlers/float.type-handler';
export { IdTypeHandler } from './handlers/id.type-handler';
export { IntTypeHandler } from './handlers/int.type-handler';
export { JsonTypeHandler, JsonbTypeHandler } from './handlers/json.type-handler';
export { PasswordTypeHandler } from './handlers/password.type-handler';
export { SecretTypeHandler } from './handlers/secret.type-handler';
export { SmallintTypeHandler } from './handlers/smallint.type-handler';
export { TextTypeHandler } from './handlers/text.type-handler';
export { TimestampTypeHandler } from './handlers/timestamp.type-handler';
export { VarcharTypeHandler } from './handlers/varchar.type-handler';
