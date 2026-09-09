"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArrayTypeHandler = void 0;
// reject-null-elements-in-array-columns: `rules.minLength` and the null/undefined element
// rejection below both need the identical dual error shape, so it lives here once instead of
// being duplicated verbatim in each branch.
//
// F4b (Judgment Day round 1, hardening): the structured shape is reserved for when a
// translation actually exists — without one there is nothing for the frontend to
// translate, so fall back to a plain Error, identical to every other handler's failure
// mode, instead of a StructuredHandlerError carrying an empty `translation: ''`.
function throwFieldError(message, translationKey) {
    if (typeof translationKey === 'string' && translationKey.length > 0) {
        const structuredError = { message, translation: translationKey };
        throw structuredError;
    }
    throw new Error(message);
}
exports.ArrayTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (!Array.isArray(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected array, got ${typeof value}`);
        }
        // Required many-to-many minimum (enforce-required-many-to-many-relationships, design.md
        // D2/D3): `rules.minLength` is emitted by the CLI's field-schema generator ONLY for a
        // many-to-many relationship's write-key sibling entry (`<singular>Ids`) when the YAML
        // declares `nullable: false`. `rules.translationKey` travels alongside it so this handler
        // never hardcodes a per-field message — it just forwards the key the schema carries.
        const minLength = options?.rules?.minLength;
        if (typeof minLength === 'number' && value.length < minLength) {
            const message = `${options?.fieldName ?? 'Field'}: expected at least ${minLength} element(s), got ${value.length}`;
            throwFieldError(message, options?.rules?.translationKey);
        }
        // reject-null-elements-in-array-columns: `options.nullable` describes the COLUMN (whether
        // the property itself may be absent), never the ELEMENT — the emitted schema carries no
        // per-element nullability signal, so this check is unconditional and runs regardless of
        // `nullable`. It validates presence of an element (index-based, `null`/`undefined`), not its
        // type: the schema loses the element's declared type at generation time, so type checking is
        // out of scope here (design.md D3/D4). Runs LAST so no case already covered by minLength
        // changes message (design.md D6).
        const nullIndex = value.findIndex((element) => element === null || element === undefined);
        if (nullIndex !== -1) {
            const message = `${options?.fieldName ?? 'Field'}[${nullIndex}]: element must not be null or undefined`;
            throwFieldError(message, options?.rules?.translationKey);
        }
    },
};
//# sourceMappingURL=array.type-handler.js.map