"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecimalValueObject = void 0;
const common_1 = require("@nestjs/common");
const number_value_object_1 = require("./number.value-object");
class DecimalValueObject extends number_value_object_1.NumberValueObject {
    set value(value) {
        if (value != null && !(this.validationRules.undefinable && value === undefined)) {
            // get integers and decimals length
            const decimalCounter = this.decimalCount(value);
            const integersLimit = this.validationRules.decimals[0] - this.validationRules.decimals[1];
            const decimalsLimit = this.validationRules.decimals[1];
            if (decimalCounter.integers > integersLimit)
                throw new common_1.BadRequestException(`Value for ${this.validationRules.name} is too large, has a maximum length of ${integersLimit} integers in ${value} number`);
            if (decimalCounter.decimals > decimalsLimit)
                throw new common_1.BadRequestException(`Value for ${this.validationRules.name} is too large, has a maximum length of ${decimalsLimit} decimals in ${value} number`);
        }
        super.value = value;
    }
    get value() {
        const val = super.value;
        return typeof val === 'number'
            ? val
            : Number.isNaN(Number.parseFloat(val))
                ? val
                : Number.parseFloat(val);
    }
    toString() {
        return this.value?.toString() ?? '';
    }
    decimalCount(value) {
        // get absolute value of number and convert to string
        const n = String(Math.abs(value));
        if (n.includes('.')) {
            return {
                integers: n.split('.')[0].length,
                decimals: n.split('.')[1].length,
            };
        }
        // String Does Not Contain Decimal
        return {
            integers: n.length,
            decimals: 0,
        };
    }
}
exports.DecimalValueObject = DecimalValueObject;
//# sourceMappingURL=decimal.value-object.js.map