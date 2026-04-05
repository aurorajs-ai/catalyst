// interfaces
export { HandlerMeta } from './handler-meta.interface';
export { FieldSchema, TypeHandler, TypeHandlerOptions } from './type-handler.interface';

// decorators and functions
export { Format } from './format.decorator';
export { ApplySchema } from './pipeline.decorator';
export { Sanitize } from './sanitize.decorator';
export { formatRecord, sanitizeRecord } from './type-handler.functions';

// type → handler map
export { typeHandlers } from './type-handlers';

// individual handlers (for custom overrides or testing)
export { ArrayTypeHandler } from './handlers/array.type-handler';
export { BigintTypeHandler } from './handlers/bigint.type-handler';
export { BooleanTypeHandler } from './handlers/boolean.type-handler';
export { CharTypeHandler } from './handlers/char.type-handler';
export { DateTypeHandler } from './handlers/date.type-handler';
export { DecimalTypeHandler } from './handlers/decimal.type-handler';
export { EnumTypeHandler } from './handlers/enum.type-handler';
export { IdTypeHandler } from './handlers/id.type-handler';
export { IntTypeHandler } from './handlers/int.type-handler';
export { JsonTypeHandler, JsonbTypeHandler } from './handlers/json.type-handler';
export { PasswordTypeHandler } from './handlers/password.type-handler';
export { SmallintTypeHandler } from './handlers/smallint.type-handler';
export { TextTypeHandler } from './handlers/text.type-handler';
export { TimestampTypeHandler } from './handlers/timestamp.type-handler';
export { VarcharTypeHandler } from './handlers/varchar.type-handler';
