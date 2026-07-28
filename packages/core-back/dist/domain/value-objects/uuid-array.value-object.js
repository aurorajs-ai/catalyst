"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UuidArrayValueObject = void 0;
const json_value_object_1 = require("./json.value-object");
class UuidArrayValueObject extends json_value_object_1.JsonValueObject {
    get length() {
        return super.value?.length;
    }
    isArray() {
        return Array.isArray(super.value);
    }
}
exports.UuidArrayValueObject = UuidArrayValueObject;
//# sourceMappingURL=uuid-array.value-object.js.map