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
 * Field paths for which the deprecated `readonly` alias has already produced
 * one deprecation warning (add-create-only-property-semantics, design D8).
 * Module-level so the warning is deduplicated across every call in the
 * process, not per invocation — `sanitizeRecord` runs on every write.
 *
 * KNOWN LIMITATION (round 2 review, not fixed — no clean fix available): the
 * key is the bare field path, with no aggregate/module identity folded in.
 * `sanitizeRecord`'s signature (`payload`, `schema: FieldSchema[]`, …) never
 * receives one — neither `FieldSchema` nor `FieldSchemaRelation` carries an
 * owning aggregate/module name, and `pathPrefix` only threads RELATION
 * nesting, not module identity. Two different modules that both declare a
 * field named e.g. `code` therefore share ONE dedup key: only the FIRST
 * module to hit this path ever warns, silencing the migration signal for
 * every later module still on the deprecated spelling. Inventing an identity
 * here (a caller-supplied label, a global registration step) would be a new
 * cross-cutting parameter/contract change for a dedup nicety on a
 * DEPRECATION signal, not a correctness guard (the actual write-safety
 * guards — `readOnly`/`createOnly` rejection — do not depend on this key at
 * all). Left as-is; document the limitation rather than force a hacky key.
 */
const deprecatedAliasWarned = new Set();
/**
 * Dedup key for the three warning `Set`s in this module: the SCHEMA path with
 * every array index stripped (`tags[0]` -> `tags`, `tags[3]` -> `tags`), not
 * the per-occurrence path. `sanitizeRecord` recurses into a `cardinality:
 * 'many'` relation with `` `${fieldPath}[${index}]` `` (see the
 * `field.cardinality === 'many'` branch below), so keying dedup by the raw
 * path let a single write carrying N nested items emit N identical warnings
 * and grow the module-level `Set` by N entries — unbounded, since N comes
 * from the request payload, not the schema. The warning MESSAGE still names
 * the real occurrence path; only the dedup key is normalized.
 *
 * Does NOT disambiguate by owning module/aggregate (see the limitation noted
 * on `deprecatedAliasWarned` above) — a field name is unique only WITHIN one
 * schema, not across every schema in the process.
 */
function toSchemaDedupKey(fieldPath) {
    return fieldPath.replaceAll(/\[\d+\]/g, '');
}
function warnDeprecatedReadonlyAliasOnce(fieldPath) {
    const dedupKey = toSchemaDedupKey(fieldPath);
    if (deprecatedAliasWarned.has(dedupKey))
        return;
    deprecatedAliasWarned.add(dedupKey);
    console.warn(`${fieldPath}: field-schema entry uses the deprecated "readonly" key. Regenerate this ` +
        `module (or hand-edit the *.field-schema.ts) to the canonical "readOnly" spelling — ` +
        `"readonly" is removed in @aurorajs.dev/core-back@3.0.0.`);
}
const bothSpellingsWarned = new Set();
/**
 * Both the canonical `readOnly` and the deprecated `readonly` are declared on
 * the same entry (add-create-only-property-semantics, M1 fix; round 2:
 * failed OPEN on disagreement, fixed to fail CLOSED). Picking the canonical
 * spelling unconditionally (`field.readOnly ?? field.readonly`, which only
 * falls back when `readOnly` is `undefined`) let a `readOnly: false` +
 * `readonly: true` entry silently become WRITABLE — a `console.warn` is not
 * a guard, and this exact compatibility window exists for hand-authored or
 * un-regenerated schemas that never passed the loader, the one population
 * where this disagreement can actually reach the runtime. When the two
 * spellings DISAGREE, the caller (below) now applies the STRICTER value
 * (`true` wins) — mirroring how the sibling `readOnly` + `createOnly`
 * conflict a few lines down is already resolved. Names the field path and
 * the resolved effective value so the reader can see which one won.
 */
function warnBothSpellingsDeclaredOnce(fieldPath, effectiveValue) {
    const dedupKey = toSchemaDedupKey(fieldPath);
    if (bothSpellingsWarned.has(dedupKey))
        return;
    bothSpellingsWarned.add(dedupKey);
    console.warn(`${fieldPath}: field-schema entry declares BOTH "readOnly" and the deprecated "readonly" — ` +
        `effective "readOnly: ${effectiveValue}" (if the two disagree, the STRICTER value wins). ` +
        `Remove the deprecated "readonly" key; declare only "readOnly". This should never reach the ` +
        `runtime this way: the schema loader rejects the combination at generation time.`);
}
const conflictingFlagsWarned = new Set();
function warnConflictingFlagsOnce(fieldPath) {
    const dedupKey = toSchemaDedupKey(fieldPath);
    if (conflictingFlagsWarned.has(dedupKey))
        return;
    conflictingFlagsWarned.add(dedupKey);
    console.warn(`${fieldPath}: field-schema entry declares both "readOnly" (or its deprecated alias) and ` +
        `"createOnly". They are mutually exclusive — applying the stricter "readOnly" rejection. ` +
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
        // Effective readOnly value (add-create-only-property-semantics, design
        // D8; round 2: fails CLOSED on disagreement). Absent from both ⇒ not
        // readOnly. Present on only one ⇒ that one wins (and the deprecated
        // alias triggers one deduplicated warning per field path). Present on
        // BOTH ⇒ the STRICTER value wins — `true` if EITHER spelling says
        // `true` — never the canonical spelling unconditionally: that let a
        // `readOnly: false` + `readonly: true` entry silently become writable,
        // with only a `console.warn` (routinely swallowed in production) as the
        // sole signal.
        const declaresBothSpellings = field.readOnly !== undefined && field.readonly !== undefined;
        const usesDeprecatedAlias = field.readOnly === undefined && field.readonly !== undefined;
        const effectiveReadOnly = declaresBothSpellings
            ? field.readOnly === true || field.readonly === true
            : (field.readOnly ?? field.readonly);
        if (declaresBothSpellings) {
            // Narrowed to `boolean` (never `undefined`): the ternary above always
            // returns a plain boolean in this branch (`declaresBothSpellings` is
            // true), TS just cannot see that across the two separate expressions.
            warnBothSpellingsDeclaredOnce(fieldPath, effectiveReadOnly);
        }
        else if (usesDeprecatedAlias) {
            warnDeprecatedReadonlyAliasOnce(fieldPath);
        }
        // Hand-authored conflict (design D5): a schema that never passed through
        // the CLI loader could declare both flags on the same entry. The loader
        // rejects this at generation time; the runtime keeps a defensive
        // fallback — apply the stricter readOnly rejection and warn, never
        // silently pick a winner without saying so.
        if (effectiveReadOnly === true && field.createOnly === true) {
            warnConflictingFlagsOnce(fieldPath);
        }
        // readonly (non-editable-field-codegen): the key is PRESENT (the `continue`
        // above already skipped absent keys), so reject instead of validating or
        // sanitizing. Runs BEFORE the type handler lookup — a readonly field with
        // an otherwise-invalid value must surface the readonly error, not a type
        // error.
        if (effectiveReadOnly === true) {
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