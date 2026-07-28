"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Permissions = void 0;
const common_1 = require("@nestjs/common");
/**
 * Set permissions in metadata to be available in authorization guard
 * @param permissions string[]
 * @returns CustomDecorator<K>
 */
const Permissions = (...permissions) => (0, common_1.SetMetadata)('permissions', permissions);
exports.Permissions = Permissions;
//# sourceMappingURL=permissions.decorator.js.map