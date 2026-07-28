// interfaces
export {
  FieldSchema,
  FieldSchemaRelation,
  FieldSchemaScalar,
  TypeHandler,
  TypeHandlerOptions,
} from './shared/type-handler.types';

// decorators and functions
export { ApplySchema } from './decorators/apply-schema.decorator';
export { Format } from './decorators/format.decorator';
export { Sanitize } from './decorators/sanitize.decorator';
export { formatRecord } from './functions/format-record.functions';
export { sanitizeRecord } from './functions/sanitize-record.function';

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
