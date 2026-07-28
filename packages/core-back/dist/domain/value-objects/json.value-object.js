"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonValueObject = void 0;
const common_1 = require("@nestjs/common");
const shared_1 = require("../shared");
const value_object_1 = require("./value-object");
class JsonValueObject extends value_object_1.ValueObject {
    set value(value) {
        if (value === '')
            value = null; // avoid empty value, throw a error to parse
        if (typeof value === 'string') {
            if (!shared_1.Json.isValid(value)) {
                throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has to be a valid JSON, value ${value} is not a valid JSON`);
            }
            super.value = JSON.parse(value);
        }
        else {
            super.value = value;
        }
    }
    get value() {
        return super.value;
    }
    toString() {
        return JSON.stringify(this.value);
    }
}
exports.JsonValueObject = JsonValueObject;
//# sourceMappingURL=json.value-object.js.map