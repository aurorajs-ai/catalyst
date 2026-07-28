"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntValueObject = void 0;
const common_1 = require("@nestjs/common");
const number_value_object_1 = require("./number.value-object");
class IntValueObject extends number_value_object_1.NumberValueObject {
    set value(value) {
        if (value !== undefined && value !== null && !Number.isInteger(value))
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has to be a integer value`);
        super.value = value;
    }
    get value() {
        return super.value;
    }
    toString() {
        return this.value?.toString() ?? '';
    }
}
exports.IntValueObject = IntValueObject;
//# sourceMappingURL=int.value-object.js.map