"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PasswordValueObject = void 0;
const shared_1 = require("../shared");
const string_value_object_1 = require("./string.value-object");
class PasswordValueObject extends string_value_object_1.StringValueObject {
    set value(value) {
        this.validateStringRules(value);
        super.value = value && this.data.haveToEncrypt ? shared_1.Crypt.hash(value) : value;
    }
    get value() {
        return super.value;
    }
}
exports.PasswordValueObject = PasswordValueObject;
//# sourceMappingURL=password.value-object.js.map