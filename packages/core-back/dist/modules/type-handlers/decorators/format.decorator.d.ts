import { FieldSchema } from '../shared/type-handler.types';
/**
 * Method decorator that formats the return value through the
 * type handler pipeline after the method executes.
 *
 * Automatically detects the return shape:
 *   - Single object  → formats the object
 *   - Array          → formats each element
 *   - Pagination     → formats each element in .rows
 *
 * Reads timezone from the last argument (HandlerMeta).
 *
 * @example
 * @Format(IamTagFieldSchema)
 * async main(query?, constraint?, meta?: HandlerMeta): Promise<IamTag[]> { }
 */
export declare function Format(schema: FieldSchema[]): MethodDecorator;
//# sourceMappingURL=format.decorator.d.ts.map