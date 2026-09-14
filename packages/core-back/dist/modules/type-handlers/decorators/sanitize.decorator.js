"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Sanitize = Sanitize;
const sanitize_record_function_1 = require("../functions/sanitize-record.function");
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
function Sanitize(schemaOrOptions) {
    const { schema, payloadIndex, operation } = Array.isArray(schemaOrOptions)
        ? { schema: schemaOrOptions, payloadIndex: 0, operation: undefined }
        : {
            schema: schemaOrOptions.schema,
            payloadIndex: schemaOrOptions.payloadIndex ?? 0,
            operation: schemaOrOptions.operation,
        };
    return function (_target, _propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        descriptor.value = function (...args) {
            const payload = args[payloadIndex];
            const meta = args[args.length - 1];
            if (payload === null || payload === undefined) {
                return originalMethod.apply(this, args);
            }
            // Bulk handlers pass an array (e.g. `IamCreatePermissionsRolesHandler`
            // forwards `IamCreatePermissionRoleInput[]`). Sanitize each item.
            // Casting the array as a single Record (the previous behavior) collapsed
            // the array into `{ '0': {...}, '1': {...} }`, which then broke the
            // downstream repository's `aggregates.map(...)`.
            if (Array.isArray(payload)) {
                args[payloadIndex] = payload.map((item) => (0, sanitize_record_function_1.sanitizeRecord)(item, schema, meta?.timezone, undefined, undefined, operation));
            }
            else {
                args[payloadIndex] = (0, sanitize_record_function_1.sanitizeRecord)(payload, schema, meta?.timezone, undefined, undefined, operation);
            }
            return originalMethod.apply(this, args);
        };
        return descriptor;
    };
}
//# sourceMappingURL=sanitize.decorator.js.map