import { ArrayTypeHandler } from '../handlers/array.type-handler.js';
import { BigintTypeHandler } from '../handlers/bigint.type-handler.js';
import { BlobTypeHandler } from '../handlers/blob.type-handler.js';
import { BooleanTypeHandler } from '../handlers/boolean.type-handler.js';
import { CharTypeHandler } from '../handlers/char.type-handler.js';
import { DateTypeHandler } from '../handlers/date.type-handler.js';
import { DateTimeTypeHandler } from '../handlers/datetime.type-handler.js';
import { DecimalTypeHandler } from '../handlers/decimal.type-handler.js';
import { EncryptedTypeHandler } from '../handlers/encrypted.type-handler.js';
import { EnumTypeHandler } from '../handlers/enum.type-handler.js';
import { FloatTypeHandler } from '../handlers/float.type-handler.js';
import { IdTypeHandler } from '../handlers/id.type-handler.js';
import { IntTypeHandler } from '../handlers/int.type-handler.js';
import { JsonTypeHandler, JsonbTypeHandler } from '../handlers/json.type-handler.js';
import { PasswordTypeHandler } from '../handlers/password.type-handler.js';
import { SecretTypeHandler } from '../handlers/secret.type-handler.js';
import { SmallintTypeHandler } from '../handlers/smallint.type-handler.js';
import { TextTypeHandler } from '../handlers/text.type-handler.js';
import { TimestampTypeHandler } from '../handlers/timestamp.type-handler.js';
import { VarcharTypeHandler } from '../handlers/varchar.type-handler.js';
import { TypeHandler } from './type-handler.types.js';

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
  encrypted: EncryptedTypeHandler,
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
