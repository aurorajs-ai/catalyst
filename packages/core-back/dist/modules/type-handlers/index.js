"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VarcharTypeHandler = exports.TimestampTypeHandler = exports.TextTypeHandler = exports.SmallintTypeHandler = exports.SecretTypeHandler = exports.PasswordTypeHandler = exports.JsonbTypeHandler = exports.JsonTypeHandler = exports.IntTypeHandler = exports.IdTypeHandler = exports.FloatTypeHandler = exports.EnumTypeHandler = exports.DecimalTypeHandler = exports.DateTimeTypeHandler = exports.DateTypeHandler = exports.CharTypeHandler = exports.BooleanTypeHandler = exports.BlobTypeHandler = exports.BigintTypeHandler = exports.ArrayTypeHandler = exports.typeHandlers = exports.registerMaskedPropertySchemas = exports.isMaskedPropertyType = exports.getRegisteredSchema = exports.MASKED_PROPERTY_TYPES = exports.assertNoMaskedPropertyReferences = exports.MaskedPropertyQueryError = exports.unsafeAllowMaskedPropertyQuery = exports.exemptionCovers = exports.sanitizeRecord = exports.SANITIZE_OPERATION = exports.formatRecord = exports.Sanitize = exports.Format = exports.ApplySchema = void 0;
// decorators and functions
var apply_schema_decorator_1 = require("./decorators/apply-schema.decorator");
Object.defineProperty(exports, "ApplySchema", { enumerable: true, get: function () { return apply_schema_decorator_1.ApplySchema; } });
var format_decorator_1 = require("./decorators/format.decorator");
Object.defineProperty(exports, "Format", { enumerable: true, get: function () { return format_decorator_1.Format; } });
var sanitize_decorator_1 = require("./decorators/sanitize.decorator");
Object.defineProperty(exports, "Sanitize", { enumerable: true, get: function () { return sanitize_decorator_1.Sanitize; } });
var format_record_functions_1 = require("./functions/format-record.functions");
Object.defineProperty(exports, "formatRecord", { enumerable: true, get: function () { return format_record_functions_1.formatRecord; } });
var sanitize_record_function_1 = require("./functions/sanitize-record.function");
Object.defineProperty(exports, "SANITIZE_OPERATION", { enumerable: true, get: function () { return sanitize_record_function_1.SANITIZE_OPERATION; } });
Object.defineProperty(exports, "sanitizeRecord", { enumerable: true, get: function () { return sanitize_record_function_1.sanitizeRecord; } });
// masked-property query guard (guard-masked-properties-in-query-dsl)
var masked_property_exemption_1 = require("./masked-properties/masked-property-exemption");
Object.defineProperty(exports, "exemptionCovers", { enumerable: true, get: function () { return masked_property_exemption_1.exemptionCovers; } });
Object.defineProperty(exports, "unsafeAllowMaskedPropertyQuery", { enumerable: true, get: function () { return masked_property_exemption_1.unsafeAllowMaskedPropertyQuery; } });
var masked_property_query_error_1 = require("./masked-properties/masked-property-query.error");
Object.defineProperty(exports, "MaskedPropertyQueryError", { enumerable: true, get: function () { return masked_property_query_error_1.MaskedPropertyQueryError; } });
var masked_property_query_guard_1 = require("./masked-properties/masked-property-query.guard");
Object.defineProperty(exports, "assertNoMaskedPropertyReferences", { enumerable: true, get: function () { return masked_property_query_guard_1.assertNoMaskedPropertyReferences; } });
// `getRegisteredAggregateNames` is deliberately NOT re-exported: its only consumers are this
// package's own specs (asserting `DrizzleConfigModule.forRoot()` populated the registry), and a
// published surface with no production consumer is a maintenance promise nobody asked for.
var masked_property_registry_1 = require("./masked-properties/masked-property-registry");
Object.defineProperty(exports, "MASKED_PROPERTY_TYPES", { enumerable: true, get: function () { return masked_property_registry_1.MASKED_PROPERTY_TYPES; } });
Object.defineProperty(exports, "getRegisteredSchema", { enumerable: true, get: function () { return masked_property_registry_1.getRegisteredSchema; } });
// Exported alongside the LIST: without it, every out-of-package consumer that needs to ask
// "is this type masked?" hand-rolls the same predicate with its own cast, so the list is
// single-sourced while the test that reads it is written three times over.
Object.defineProperty(exports, "isMaskedPropertyType", { enumerable: true, get: function () { return masked_property_registry_1.isMaskedPropertyType; } });
Object.defineProperty(exports, "registerMaskedPropertySchemas", { enumerable: true, get: function () { return masked_property_registry_1.registerMaskedPropertySchemas; } });
// type → handler map
var type_handler_mapper_1 = require("./shared/type-handler.mapper");
Object.defineProperty(exports, "typeHandlers", { enumerable: true, get: function () { return type_handler_mapper_1.typeHandlers; } });
// individual handlers (for custom overrides or testing)
var array_type_handler_1 = require("./handlers/array.type-handler");
Object.defineProperty(exports, "ArrayTypeHandler", { enumerable: true, get: function () { return array_type_handler_1.ArrayTypeHandler; } });
var bigint_type_handler_1 = require("./handlers/bigint.type-handler");
Object.defineProperty(exports, "BigintTypeHandler", { enumerable: true, get: function () { return bigint_type_handler_1.BigintTypeHandler; } });
var blob_type_handler_1 = require("./handlers/blob.type-handler");
Object.defineProperty(exports, "BlobTypeHandler", { enumerable: true, get: function () { return blob_type_handler_1.BlobTypeHandler; } });
var boolean_type_handler_1 = require("./handlers/boolean.type-handler");
Object.defineProperty(exports, "BooleanTypeHandler", { enumerable: true, get: function () { return boolean_type_handler_1.BooleanTypeHandler; } });
var char_type_handler_1 = require("./handlers/char.type-handler");
Object.defineProperty(exports, "CharTypeHandler", { enumerable: true, get: function () { return char_type_handler_1.CharTypeHandler; } });
var date_type_handler_1 = require("./handlers/date.type-handler");
Object.defineProperty(exports, "DateTypeHandler", { enumerable: true, get: function () { return date_type_handler_1.DateTypeHandler; } });
var datetime_type_handler_1 = require("./handlers/datetime.type-handler");
Object.defineProperty(exports, "DateTimeTypeHandler", { enumerable: true, get: function () { return datetime_type_handler_1.DateTimeTypeHandler; } });
var decimal_type_handler_1 = require("./handlers/decimal.type-handler");
Object.defineProperty(exports, "DecimalTypeHandler", { enumerable: true, get: function () { return decimal_type_handler_1.DecimalTypeHandler; } });
var enum_type_handler_1 = require("./handlers/enum.type-handler");
Object.defineProperty(exports, "EnumTypeHandler", { enumerable: true, get: function () { return enum_type_handler_1.EnumTypeHandler; } });
var float_type_handler_1 = require("./handlers/float.type-handler");
Object.defineProperty(exports, "FloatTypeHandler", { enumerable: true, get: function () { return float_type_handler_1.FloatTypeHandler; } });
var id_type_handler_1 = require("./handlers/id.type-handler");
Object.defineProperty(exports, "IdTypeHandler", { enumerable: true, get: function () { return id_type_handler_1.IdTypeHandler; } });
var int_type_handler_1 = require("./handlers/int.type-handler");
Object.defineProperty(exports, "IntTypeHandler", { enumerable: true, get: function () { return int_type_handler_1.IntTypeHandler; } });
var json_type_handler_1 = require("./handlers/json.type-handler");
Object.defineProperty(exports, "JsonTypeHandler", { enumerable: true, get: function () { return json_type_handler_1.JsonTypeHandler; } });
Object.defineProperty(exports, "JsonbTypeHandler", { enumerable: true, get: function () { return json_type_handler_1.JsonbTypeHandler; } });
var password_type_handler_1 = require("./handlers/password.type-handler");
Object.defineProperty(exports, "PasswordTypeHandler", { enumerable: true, get: function () { return password_type_handler_1.PasswordTypeHandler; } });
var secret_type_handler_1 = require("./handlers/secret.type-handler");
Object.defineProperty(exports, "SecretTypeHandler", { enumerable: true, get: function () { return secret_type_handler_1.SecretTypeHandler; } });
var smallint_type_handler_1 = require("./handlers/smallint.type-handler");
Object.defineProperty(exports, "SmallintTypeHandler", { enumerable: true, get: function () { return smallint_type_handler_1.SmallintTypeHandler; } });
var text_type_handler_1 = require("./handlers/text.type-handler");
Object.defineProperty(exports, "TextTypeHandler", { enumerable: true, get: function () { return text_type_handler_1.TextTypeHandler; } });
var timestamp_type_handler_1 = require("./handlers/timestamp.type-handler");
Object.defineProperty(exports, "TimestampTypeHandler", { enumerable: true, get: function () { return timestamp_type_handler_1.TimestampTypeHandler; } });
var varchar_type_handler_1 = require("./handlers/varchar.type-handler");
Object.defineProperty(exports, "VarcharTypeHandler", { enumerable: true, get: function () { return varchar_type_handler_1.VarcharTypeHandler; } });
//# sourceMappingURL=index.js.map