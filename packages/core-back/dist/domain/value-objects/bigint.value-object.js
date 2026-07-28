"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BigintValueObject = void 0;
const number_value_object_1 = require("./number.value-object");
class BigintValueObject extends number_value_object_1.NumberValueObject {
    set value(value) {
        if (typeof value === 'string') {
            super.value = value ? Number(value) : null;
        }
        else {
            super.value = value;
        }
    }
    get value() {
        return super.value;
    }
}
exports.BigintValueObject = BigintValueObject;
//# sourceMappingURL=bigint.value-object.js.map