"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArrayTypeHandler = void 0;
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
            const translationKey = options?.rules?.translationKey;
            // F4b (Judgment Day round 1, hardening): the structured shape is reserved for when a
            // translation actually exists — without one there is nothing for the frontend to
            // translate, so fall back to a plain Error, identical to every other handler's failure
            // mode, instead of a StructuredHandlerError carrying an empty `translation: ''`.
            if (typeof translationKey === 'string' && translationKey.length > 0) {
                const structuredError = { message, translation: translationKey };
                throw structuredError;
            }
            throw new Error(message);
        }
    },
};
//# sourceMappingURL=array.type-handler.js.map