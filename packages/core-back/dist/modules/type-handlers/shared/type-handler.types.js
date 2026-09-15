"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFieldSchemaRelation = isFieldSchemaRelation;
exports.isStructuredHandlerError = isStructuredHandlerError;
exports.buildUnregisteredTypeErrorMessage = buildUnregisteredTypeErrorMessage;
exports.buildReadonlyFieldRejectedMessage = buildReadonlyFieldRejectedMessage;
exports.buildCreateOnlyFieldRejectedMessage = buildCreateOnlyFieldRejectedMessage;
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
/**
 * Builds the rejection message for a `readOnly: true` entry PRESENT in a
 * write payload (non-editable-field-codegen). Sibling of
 * `buildUnregisteredTypeErrorMessage` — sharing this module keeps the
 * pipeline's own error wording from drifting between call sites. Mirrors the
 * `${fieldName}: ...` shape every type handler already uses for its own
 * validation errors, including the dot-path (with array index for
 * `cardinality: 'many'`) `sanitizeRecord` threads through `pathPrefix`.
 */
function buildReadonlyFieldRejectedMessage(fieldName) {
    return `${fieldName}: property is readonly and cannot be written by a client.`;
}
/**
 * Builds the rejection message for a `createOnly: true` entry PRESENT in an
 * UPDATE payload (add-create-only-property-semantics). Sibling of
 * `buildReadonlyFieldRejectedMessage` and `buildUnregisteredTypeErrorMessage`
 * — sharing this module keeps the pipeline's own error wording from drifting
 * between call sites. The reason is deliberately distinct from the readonly
 * one: the property IS writable, just not after creation.
 */
function buildCreateOnlyFieldRejectedMessage(fieldName) {
    return `${fieldName}: property is createOnly and cannot be modified after creation.`;
}
//# sourceMappingURL=type-handler.types.js.map