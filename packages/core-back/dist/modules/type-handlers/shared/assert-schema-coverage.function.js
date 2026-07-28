"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertSchemaCoverage = assertSchemaCoverage;
const common_1 = require("@nestjs/common");
const type_handler_mapper_1 = require("./type-handler.mapper");
const type_handler_types_1 = require("./type-handler.types");
/**
 * Schema-level guard, independent of any runtime payload/record:
 * `retire-encrypted-type-and-fail-fast-unknown-types` (code-review finding
 * "guard NOT presence-gated").
 *
 * The regular sanitize/format recursion is DRIVEN BY THE PAYLOAD — both
 * functions skip a scalar entry when `field.name` is absent from the record
 * (`if (!(field.name in result)) continue;`), and skip a relation entry
 * whose value is `null`/`undefined`. That means a field the caller simply
 * never sends (or a relation the caller never loads) would NEVER reach the
 * unregistered-type check — exactly how `type: encrypted` went unnoticed on
 * reads that omitted it. `assertSchemaCoverage` walks the FULL schema
 * declaration (recursing into every relation's `target()`), regardless of
 * what any particular request contains, and throws the same actionable,
 * `InternalServerErrorException` used by the per-record guards.
 *
 * A type drift is a SERVER CONFIGURATION error (the schema declares a type
 * the registry doesn't know), never a client's fault — hence 500, not 400.
 *
 * Two WeakSets, two different lifetimes:
 * - `confirmed` is module-level and persists across calls: once a schema
 *   (by array reference) has been walked without throwing, repeat calls
 *   with that same reference are O(1) — the full walk runs once per
 *   distinct FieldSchema, not once per request. A schema that DID throw is
 *   never added here, so it keeps failing loudly on every subsequent call
 *   (a config bug doesn't get "fixed" by having been reported once).
 * - `visiting` is created fresh per external call and threaded through the
 *   recursion — it exists only to break cycles from bidirectional relation
 *   thunks (A → B → A): a schema is marked "being visited" BEFORE its
 *   relation targets are recursed into, so the return trip (B → A) sees A
 *   already in progress and stops instead of looping forever.
 */
const confirmed = new WeakSet();
function assertSchemaCoverage(schema, pathPrefix = '', visiting = new WeakSet()) {
    if (confirmed.has(schema) || visiting.has(schema))
        return;
    visiting.add(schema);
    for (const field of schema) {
        const fieldPath = pathPrefix ? `${pathPrefix}.${field.name}` : field.name;
        if ((0, type_handler_types_1.isFieldSchemaRelation)(field)) {
            assertSchemaCoverage(field.target(), fieldPath, visiting);
            continue;
        }
        if (!type_handler_mapper_1.typeHandlers[field.type]) {
            throw new common_1.InternalServerErrorException((0, type_handler_types_1.buildUnregisteredTypeErrorMessage)(fieldPath, field.type, Object.keys(type_handler_mapper_1.typeHandlers)));
        }
    }
    confirmed.add(schema);
}
//# sourceMappingURL=assert-schema-coverage.function.js.map