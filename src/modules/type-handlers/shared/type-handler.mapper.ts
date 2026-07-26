import { ArrayTypeHandler } from '../handlers/array.type-handler';
import { BigintTypeHandler } from '../handlers/bigint.type-handler';
import { BlobTypeHandler } from '../handlers/blob.type-handler';
import { BooleanTypeHandler } from '../handlers/boolean.type-handler';
import { CharTypeHandler } from '../handlers/char.type-handler';
import { DateTypeHandler } from '../handlers/date.type-handler';
import { DateTimeTypeHandler } from '../handlers/datetime.type-handler';
import { DecimalTypeHandler } from '../handlers/decimal.type-handler';
import { EnumTypeHandler } from '../handlers/enum.type-handler';
import { FloatTypeHandler } from '../handlers/float.type-handler';
import { IdTypeHandler } from '../handlers/id.type-handler';
import { IntTypeHandler } from '../handlers/int.type-handler';
import { JsonTypeHandler, JsonbTypeHandler } from '../handlers/json.type-handler';
import { PasswordTypeHandler } from '../handlers/password.type-handler';
import { SecretTypeHandler } from '../handlers/secret.type-handler';
import { SmallintTypeHandler } from '../handlers/smallint.type-handler';
import { TextTypeHandler } from '../handlers/text.type-handler';
import { TimestampTypeHandler } from '../handlers/timestamp.type-handler';
import { VarcharTypeHandler } from '../handlers/varchar.type-handler';
import { TypeHandler } from './type-handler.types';

/**
 * Direct mapping: Aurora YAML type → TypeHandler.
 * To add a new type, just add a line here.
 *
 * `manyToMany` and `relationship` (aurora-2.0.json `type` enum) are
 * deliberately ABSENT: aurora-catalyst-cli never emits either as a literal
 * field-schema `type` string — both are resolved at generation time into a
 * `{ type: 'relation', cardinality, target }` entry (see
 * property-mappers.ts::makeScalarEntry and the relationship-handling
 * branches around it). `isFieldSchemaRelation` intercepts `type: 'relation'`
 * before this map is ever consulted, so no handler is needed — or possible —
 * for those two YAML-level type names.
 */
export const typeHandlers: Record<string, TypeHandler> = {
  id: IdTypeHandler,
  varchar: VarcharTypeHandler,
  text: TextTypeHandler,
  char: CharTypeHandler,
  password: PasswordTypeHandler,
  secret: SecretTypeHandler,
  int: IntTypeHandler,
  smallint: SmallintTypeHandler,
  bigint: BigintTypeHandler,
  decimal: DecimalTypeHandler,
  float: FloatTypeHandler,
  boolean: BooleanTypeHandler,
  date: DateTypeHandler,
  dateTime: DateTimeTypeHandler,
  timestamp: TimestampTypeHandler,
  enum: EnumTypeHandler,
  json: JsonTypeHandler,
  jsonb: JsonbTypeHandler,
  array: ArrayTypeHandler,
  blob: BlobTypeHandler,
  'blob.tiny': BlobTypeHandler,
  'blob.medium': BlobTypeHandler,
  'blob.long': BlobTypeHandler,
};
