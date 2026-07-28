"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFieldSchemaRelation = isFieldSchemaRelation;
exports.isStructuredHandlerError = isStructuredHandlerError;
exports.buildUnregisteredTypeErrorMessage = buildUnregisteredTypeErrorMessage;
/**
 * Type guard: narrows a FieldSchema to its relation variant.
 * Needed because `FieldSchemaScalar.type` is `string`, which syntactically
 * overlaps with the `'relation'` literal and prevents TS from narrowing
 * on `field.type === 'relation'` alone.
 */
function isFieldSchemaRelation(field) {
    return field.type === 'relation';
}
/**
 * Type guard: distinguishes a `StructuredHandlerError` from a plain `Error` (or any other
 * thrown value) so `sanitizeRecord`'s catch block can preserve it instead of collapsing it
 * to `error.message`.
 */
function isStructuredHandlerError(error) {
    return (typeof error === 'object' &&
        error !== null &&
        typeof error.message === 'string' &&
        typeof error.translation === 'string');
}
/**
 * Builds the fail-fast message for a field whose declared `type` has no entry in
 * `typeHandlers` (retire-encrypted-type-and-fail-fast-unknown-types). Shared by
 * `sanitizeRecord` and `formatRecordInPlace` so the wording never drifts between
 * the two call sites. Mirrors the `${fieldName}: ...` shape every handler already
 * uses for its own validation errors.
 */
function buildUnregisteredTypeErrorMessage(fieldName, type, registeredTypes) {
    return `${fieldName}: no type handler registered for type "${type}". Registered types: ${registeredTypes.join(', ')}.`;
}
//# sourceMappingURL=type-handler.types.js.map