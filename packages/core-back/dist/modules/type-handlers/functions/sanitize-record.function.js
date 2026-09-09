"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeRecord = sanitizeRecord;
const common_1 = require("@nestjs/common");
const assert_schema_coverage_function_1 = require("../shared/assert-schema-coverage.function");
const type_handler_mapper_1 = require("../shared/type-handler.mapper");
const type_handler_types_1 = require("../shared/type-handler.types");
/**
 * Pure function: validate + sanitize a record against a field schema.
 * Used by @Sanitize decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested payloads
 * using the thunked target schema. Errors accumulate across the whole tree
 * and are thrown as a single BadRequestException at the root call.
 *
 * `errorSink` mixes plain strings (15/16 handlers — unchanged) with
 * `StructuredHandlerError` objects (enforce-required-many-to-many-relationships,
 * design.md D3 — currently `ArrayTypeHandler`'s `rules.minLength` violation and its
 * null/undefined element rejection, reject-null-elements-in-array-columns).
 * Additive/backward-compatible: existing consumers that only ever saw strings
 * still see strings from every handler except the new one.
 *
 * `assertSchemaCoverage` runs first and independently of `payload`: a field
 * whose declared `type` has no entry in `typeHandlers` is a SERVER
 * CONFIGURATION error (schema/registry drift, e.g. the retired `encrypted`),
 * never the caller's fault — so it throws `InternalServerErrorException`
 * (500) immediately, outside `errorSink`, rather than accumulating alongside
 * per-record `BadRequestException` (400) validation failures below
 * (retire-encrypted-type-and-fail-fast-unknown-types).
 */
function sanitizeRecord(payload, schema, timezone, pathPrefix = '', errorSink = []) {
    (0, assert_schema_coverage_function_1.assertSchemaCoverage)(schema, pathPrefix);
    const result = { ...payload };
    for (const field of schema) {
        if (!(field.name in result))
            continue;
        const fieldPath = pathPrefix ? `${pathPrefix}.${field.name}` : field.name;
        if ((0, type_handler_types_1.isFieldSchemaRelation)(field)) {
            const value = result[field.name];
            if (value === null || value === undefined)
                continue;
            const targetSchema = field.target();
            if (field.cardinality === 'one') {
                result[field.name] = sanitizeRecord(value, targetSchema, timezone, fieldPath, errorSink);
            }
            else if (field.cardinality === 'many' && Array.isArray(value)) {
                result[field.name] = value.map((item, index) => sanitizeRecord(item, targetSchema, timezone, `${fieldPath}[${index}]`, errorSink));
            }
            continue;
        }
        // readonly (non-editable-field-codegen): the key is PRESENT (the `continue`
        // above already skipped absent keys), so reject instead of validating or
        // sanitizing. Runs BEFORE the type handler lookup — a readonly field with
        // an otherwise-invalid value must surface the readonly error, not a type
        // error.
        if (field.readonly === true) {
            errorSink.push((0, type_handler_types_1.buildReadonlyFieldRejectedMessage)(fieldPath));
            continue;
        }
        const handler = type_handler_mapper_1.typeHandlers[field.type];
        // Unreachable in practice: assertSchemaCoverage (above) already threw for
        // this exact schema if any entry's type had no handler. Kept as a
        // defensive type-narrowing guard (typeHandlers is Record<string,
        // TypeHandler | undefined> from TS's point of view).
        if (!handler)
            continue;
        // A cleared form input arrives as "" — on a nullable column that means
        // "no value", never the literal empty string (a unique index treats "" as a
        // real value and collides on the second row). Runs BEFORE validate so
        // non-string types do not reject "" with a type error first. A field that is
        // NOT nullable keeps its "" — rejecting it belongs to rules.minLength.
        if (field.nullable && result[field.name] === '')
            result[field.name] = null;
        const options = {
            fieldName: fieldPath,
            maxLength: field.maxLength,
            nullable: field.nullable,
            timezone,
            enumOptions: field.enumOptions,
            decimals: field.decimals,
            rules: field.rules,
        };
        if (handler.validate) {
            try {
                handler.validate(result[field.name], options);
            }
            catch (error) {
                if ((0, type_handler_types_1.isStructuredHandlerError)(error)) {
                    errorSink.push(error);
                }
                else if (error instanceof Error) {
                    errorSink.push(error.message);
                }
                else {
                    errorSink.push(String(error));
                }
            }
        }
        if (handler.sanitize) {
            result[field.name] = handler.sanitize(result[field.name], options);
        }
    }
    if (pathPrefix === '' && errorSink.length > 0) {
        throw new common_1.BadRequestException(errorSink);
    }
    return result;
}
//# sourceMappingURL=sanitize-record.function.js.map