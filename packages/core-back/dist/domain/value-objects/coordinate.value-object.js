"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CoordinateValueObject = void 0;
const common_1 = require("@nestjs/common");
const decimal_value_object_1 = require("./decimal.value-object");
class CoordinateValueObject extends decimal_value_object_1.DecimalValueObject {
    set value(value) {
        if (value != null &&
            !/^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/.test(value.toString()))
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has to be a coordinate value`);
        super.value = value;
    }
    get value() {
        return super.value;
    }
    toString() {
        return this.value?.toString() ?? '';
    }
}
exports.CoordinateValueObject = CoordinateValueObject;
//# sourceMappingURL=coordinate.value-object.js.map