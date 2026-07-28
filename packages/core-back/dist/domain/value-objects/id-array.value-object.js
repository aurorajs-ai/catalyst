"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdArrayValueObject = void 0;
const json_value_object_1 = require("./json.value-object");
class IdArrayValueObject extends json_value_object_1.JsonValueObject {
    get length() {
        return super.value?.length;
    }
    isArray() {
        return Array.isArray(super.value);
    }
}
exports.IdArrayValueObject = IdArrayValueObject;
//# sourceMappingURL=id-array.value-object.js.map