"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatRecord = formatRecord;
const assert_schema_coverage_function_1 = require("../shared/assert-schema-coverage.function");
const type_handler_mapper_1 = require("../shared/type-handler.mapper");
const type_handler_types_1 = require("../shared/type-handler.types");
/**
 * Pure function: format a record for output (apply timezone, mask data, etc.).
 * Used by @Format decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested sub-trees
 * using the thunked target schema. The input record is serialized once at
 * the root call to strip ORM internals; recursion operates in-place on the
 * already-plain sub-trees (no re-cloning).
 */
function formatRecord(record, schema, timezone) {
    // Serialize to strip ORM internals (e.g. Sequelize instances expose
    // dataValues, _previousDataValues, etc. on spread). JSON.stringify
    // triggers .toJSON(), producing a plain object with only data fields.
    const result = JSON.parse(JSON.stringify(record));
    return formatRecordInPlace(result, schema, timezone);
}
/**
 * `pathPrefix` mirrors `sanitizeRecord`'s dot-path threading (root call: `''`;
 * `cardinality: 'one'` recursion: `${fieldPath}`; `cardinality: 'many'`:
 * `${fieldPath}[${index}]`) so an unregistered-type error message names the
 * nested field precisely instead of just its bare, ambiguous local name.
 *
 * `assertSchemaCoverage` runs first and independently of `result`: it walks
 * the full schema (regardless of which keys the record actually carries) and
 * throws `InternalServerErrorException` (500 — a server config error, not
 * the caller's fault) for any entry whose declared `type` has no handler in
 * `typeHandlers` (retire-encrypted-type-and-fail-fast-unknown-types).
 */
function formatRecordInPlace(result, schema, timezone, pathPrefix = '') {
    (0, assert_schema_coverage_function_1.assertSchemaCoverage)(schema, pathPrefix);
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
                result[field.name] = formatRecordInPlace(value, targetSchema, timezone, fieldPath);
            }
            else if (field.cardinality === 'many' && Array.isArray(value)) {
                result[field.name] = value.map((item, index) => formatRecordInPlace(item, targetSchema, timezone, `${fieldPath}[${index}]`));
            }
            continue;
        }
        const handler = type_handler_mapper_1.typeHandlers[field.type];
        // Unreachable in practice: assertSchemaCoverage (above) already threw for
        // this exact schema if any entry's type had no handler. Kept as a
        // defensive type-narrowing guard (typeHandlers is Record<string,
        // TypeHandler | undefined> from TS's point of view).
        if (!handler)
            continue;
        // Handler exists but defines no `format` (e.g. a write-only/validate-only
        // handler) — a legitimate shape, not drift. Skip it, do not throw.
        if (!handler.format)
            continue;
        const options = {
            fieldName: fieldPath,
            timezone,
            nullable: field.nullable,
            rules: field.rules,
        };
        result[field.name] = handler.format(result[field.name], options);
    }
    return result;
}
//# sourceMappingURL=format-record.functions.js.map