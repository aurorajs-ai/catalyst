"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BooleanValueObject = void 0;
const common_1 = require("@nestjs/common");
const value_object_1 = require("./value-object");
class BooleanValueObject extends value_object_1.ValueObject {
    set value(value) {
        if (value === '')
            value = null;
        if (value !== undefined && value !== null && typeof value !== 'boolean')
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has to be a boolean value`);
        super.value = value;
    }
    get value() {
        return super.value;
    }
    toString() {
        return this.value?.toString() ?? '';
    }
}
exports.BooleanValueObject = BooleanValueObject;
//# sourceMappingURL=boolean.value-object.js.map