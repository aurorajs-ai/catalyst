"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeHandlers = void 0;
const array_type_handler_1 = require("../handlers/array.type-handler");
const bigint_type_handler_1 = require("../handlers/bigint.type-handler");
const blob_type_handler_1 = require("../handlers/blob.type-handler");
const boolean_type_handler_1 = require("../handlers/boolean.type-handler");
const char_type_handler_1 = require("../handlers/char.type-handler");
const date_type_handler_1 = require("../handlers/date.type-handler");
const datetime_type_handler_1 = require("../handlers/datetime.type-handler");
const decimal_type_handler_1 = require("../handlers/decimal.type-handler");
const enum_type_handler_1 = require("../handlers/enum.type-handler");
const float_type_handler_1 = require("../handlers/float.type-handler");
const id_type_handler_1 = require("../handlers/id.type-handler");
const int_type_handler_1 = require("../handlers/int.type-handler");
const json_type_handler_1 = require("../handlers/json.type-handler");
const password_type_handler_1 = require("../handlers/password.type-handler");
const secret_type_handler_1 = require("../handlers/secret.type-handler");
const smallint_type_handler_1 = require("../handlers/smallint.type-handler");
const text_type_handler_1 = require("../handlers/text.type-handler");
const timestamp_type_handler_1 = require("../handlers/timestamp.type-handler");
const varchar_type_handler_1 = require("../handlers/varchar.type-handler");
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
exports.typeHandlers = {
    id: id_type_handler_1.IdTypeHandler,
    varchar: varchar_type_handler_1.VarcharTypeHandler,
    text: text_type_handler_1.TextTypeHandler,
    char: char_type_handler_1.CharTypeHandler,
    password: password_type_handler_1.PasswordTypeHandler,
    secret: secret_type_handler_1.SecretTypeHandler,
    int: int_type_handler_1.IntTypeHandler,
    smallint: smallint_type_handler_1.SmallintTypeHandler,
    bigint: bigint_type_handler_1.BigintTypeHandler,
    decimal: decimal_type_handler_1.DecimalTypeHandler,
    float: float_type_handler_1.FloatTypeHandler,
    boolean: boolean_type_handler_1.BooleanTypeHandler,
    date: date_type_handler_1.DateTypeHandler,
    dateTime: datetime_type_handler_1.DateTimeTypeHandler,
    timestamp: timestamp_type_handler_1.TimestampTypeHandler,
    enum: enum_type_handler_1.EnumTypeHandler,
    json: json_type_handler_1.JsonTypeHandler,
    jsonb: json_type_handler_1.JsonbTypeHandler,
    array: array_type_handler_1.ArrayTypeHandler,
    blob: blob_type_handler_1.BlobTypeHandler,
    'blob.tiny': blob_type_handler_1.BlobTypeHandler,
    'blob.medium': blob_type_handler_1.BlobTypeHandler,
    'blob.long': blob_type_handler_1.BlobTypeHandler,
};
//# sourceMappingURL=type-handler.mapper.js.map