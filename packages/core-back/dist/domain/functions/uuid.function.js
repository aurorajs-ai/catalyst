"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uuid = void 0;
const uuid_1 = require("uuid");
const uuid = (seed) => {
    if (seed) {
        const uuidSpaceName = '3eb6ecd7-2f06-4d41-934c-3f813c96982a';
        return (0, uuid_1.v5)(seed, uuidSpaceName);
    }
    return (0, uuid_1.v4)();
};
exports.uuid = uuid;
//# sourceMappingURL=uuid.function.js.map