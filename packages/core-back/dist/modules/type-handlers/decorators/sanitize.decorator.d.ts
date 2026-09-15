import { SanitizeOperation } from '../functions/sanitize-record.function';
import { FieldSchema } from '../shared/type-handler.types';
export interface SanitizeOptions {
    schema: FieldSchema[];
    payloadIndex?: number;
    /**
     * Which write operation the decorated handler performs
     * (add-create-only-property-semantics; mandatory since
     * mandatory-schema-decorator-operation). REQUIRED: the array form that
     * used to leave this undefined — and silently resolve to `'create'` — is
     * gone, because that silence is exactly what let a `createOnly` field
     * reach an update handler unrejected. Only the object form ever accepted
     * it, and the object form is now the only form.
     */
    operation: SanitizeOperation;
}
/**
 * Method decorator that sanitizes the payload argument
 * through the type handler pipeline before the method executes.
 *
 * Automatically detects the payload shape:
 *   - Single object  → sanitizes the object
 *   - Array          → sanitizes each element (used by bulk-create handlers)
 *
 * Reads timezone from the last argument (HandlerMeta).
 *
 * @example
 * @Sanitize({ schema: IamTagFieldSchema, operation: 'create' })
 * async main(payload, meta?) { }
 *
 * @Sanitize({ schema: IamTagFieldSchema, payloadIndex: 1, operation: 'update' })
 * async main(otherArg, payload, meta?) { }
 */
export declare function Sanitize(options: SanitizeOptions): MethodDecorator;
//# sourceMappingURL=sanitize.decorator.d.ts.map