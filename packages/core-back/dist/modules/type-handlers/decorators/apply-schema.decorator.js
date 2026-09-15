"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplySchema = ApplySchema;
const common_1 = require("@nestjs/common");
const format_decorator_1 = require("./format.decorator");
const sanitize_decorator_1 = require("./sanitize.decorator");
/**
 * Applies schema rules on input (sanitize) and output (format).
 * Use for write operations (create, update) that both receive and return data.
 *
 * @example
 * @ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })
 * async main(payload, constraint?, meta?) { }
 *
 * @ApplySchema({ schema: IamTagFieldSchema, payloadIndex: 1, operation: 'update' })
 * async main(otherArg, payload, meta?) { }
 */
function ApplySchema(options) {
    const { schema, payloadIndex = 0, operation } = options;
    return (0, common_1.applyDecorators)((0, format_decorator_1.Format)(schema), (0, sanitize_decorator_1.Sanitize)({ schema, payloadIndex, operation }));
}
//# sourceMappingURL=apply-schema.decorator.js.map