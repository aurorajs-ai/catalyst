import { SanitizeOperation } from '../functions/sanitize-record.function';
import { FieldSchema } from '../shared/type-handler.types';
export interface ApplySchemaOptions {
    schema: FieldSchema[];
    payloadIndex?: number;
    /**
     * Which write operation the decorated handler performs
     * (add-create-only-property-semantics). ADDITIVE and optional — omitting
     * it is indistinguishable from `'create'`. `@Format` does not accept it:
     * the read direction knows no operations.
     */
    operation?: SanitizeOperation;
}
/**
 * Applies schema rules on input (sanitize) and output (format).
 * Use for write operations (create, update) that both receive and return data.
 *
 * @example
 * @ApplySchema(IamTagFieldSchema)
 * async main(payload, constraint?, meta?) { }
 *
 * @ApplySchema({ schema: IamTagFieldSchema, payloadIndex: 1 })
 * async main(otherArg, payload, meta?) { }
 */
export declare function ApplySchema(schemaOrOptions: FieldSchema[] | ApplySchemaOptions): MethodDecorator;
//# sourceMappingURL=apply-schema.decorator.d.ts.map