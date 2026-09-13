import { SanitizeOperation } from '../functions/sanitize-record.function';
import { FieldSchema } from '../shared/type-handler.types';
export interface SanitizeOptions {
    schema: FieldSchema[];
    payloadIndex?: number;
    /**
     * Which write operation the decorated handler performs
     * (add-create-only-property-semantics). ADDITIVE and optional — omitting
     * it is indistinguishable from `'create'`, so no already-generated module
     * changes behavior. Only the object form accepts it.
     */
    operation?: SanitizeOperation;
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
 * @Sanitize(IamTagFieldSchema)
 * async main(payload, meta?) { }
 *
 * @Sanitize({ schema: IamTagFieldSchema, payloadIndex: 1 })
 * async main(otherArg, payload, meta?) { }
 */
export declare function Sanitize(schemaOrOptions: FieldSchema[] | SanitizeOptions): MethodDecorator;
//# sourceMappingURL=sanitize.decorator.d.ts.map