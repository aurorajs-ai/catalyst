"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SANITIZE_OPERATION = void 0;
exports.sanitizeRecord = sanitizeRecord;
const common_1 = require("@nestjs/common");
const assert_schema_coverage_function_1 = require("../shared/assert-schema-coverage.function");
const type_handler_mapper_1 = require("../shared/type-handler.mapper");
const type_handler_types_1 = require("../shared/type-handler.types");
/**
 * The write operation `sanitizeRecord` is enforcing against. Absent ⇒
 * `'create'`, which is byte-for-byte the behavior of every schema generated
 * before this option existed (add-create-only-property-semantics, design D3).
 */
exports.SANITIZE_OPERATION = {
    CREATE: 'create',
    UPDATE: 'update',
};
/**
 * Dedup key for `conflictingFlagsWarned` below: the SCHEMA path with every
 * array index stripped (`tags[0]` -> `tags`, `tags[3]` -> `tags`), not the
 * per-occurrence path. `sanitizeRecord` recurses into a `cardinality: 'many'`
 * relation with `` `${fieldPath}[${index}]` `` (see the `field.cardinality
 * === 'many'` branch below), so keying dedup by the raw path would let a
 * single write carrying N nested items emit N identical warnings and grow
 * the module-level `Set` by N entries — unbounded, since N comes from the
 * request payload, not the schema. The warning MESSAGE still names the real
 * occurrence path; only the dedup key is normalized.
 *
 * Does NOT disambiguate by owning module/aggregate — a field name is unique
 * only WITHIN one schema, not across every schema in the process.
 */
function toSchemaDedupKey(fieldPath) {
    return fieldPath.replaceAll(/\[\d+\]/g, '');
}
const conflictingFlagsWarned = new Set();
function warnConflictingFlagsOnce(fieldPath) {
    const dedupKey = toSchemaDedupKey(fieldPath);
    if (conflictingFlagsWarned.has(dedupKey))
        return;
    conflictingFlagsWarned.add(dedupKey);
    console.warn(`${fieldPath}: field-schema entry declares both "readOnly" and "createOnly". They are ` +
        `mutually exclusive — applying the stricter "readOnly" rejection. ` +
        `This entry should never have reached the runtime this way: the schema loader rejects the ` +
        `combination at generation time.`);
}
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
function sanitizeRecord(payload, schema, timezone, pathPrefix = '', errorSink = [], operation = exports.SANITIZE_OPERATION.CREATE) {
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
                result[field.name] = sanitizeRecord(value, targetSchema, timezone, fieldPath, errorSink, operation);
            }
            else if (field.cardinality === 'many' && Array.isArray(value)) {
                result[field.name] = value.map((item, index) => sanitizeRecord(item, targetSchema, timezone, `${fieldPath}[${index}]`, errorSink, operation));
            }
            continue;
        }
        // Hand-authored conflict (design D5): a schema that never passed through
        // the CLI loader could declare both `readOnly` and `createOnly` on the
        // same entry. The loader rejects this at generation time; the runtime
        // keeps a defensive fallback — apply the stricter readOnly rejection and
        // warn, never silently pick a winner without saying so.
        if (field.readOnly === true && field.createOnly === true) {
            warnConflictingFlagsOnce(fieldPath);
        }
        // readOnly (non-editable-field-codegen): the key is PRESENT (the `continue`
        // above already skipped absent keys), so reject instead of validating or
        // sanitizing. Runs BEFORE the type handler lookup — a readOnly field with
        // an otherwise-invalid value must surface the readOnly error, not a type
        // error.
        if (field.readOnly === true) {
            errorSink.push((0, type_handler_types_1.buildReadonlyFieldRejectedMessage)(fieldPath));
            continue;
        }
        // createOnly (add-create-only-property-semantics): the key is PRESENT
        // and the operation is 'update' — reject, same as readonly, before the
        // type handler lookup. On 'create' (the default) the field behaves as if
        // it carried no flag at all.
        if (field.createOnly === true && operation === exports.SANITIZE_OPERATION.UPDATE) {
            errorSink.push((0, type_handler_types_1.buildCreateOnlyFieldRejectedMessage)(fieldPath));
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