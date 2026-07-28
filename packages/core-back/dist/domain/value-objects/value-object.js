"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValueObject = void 0;
const common_1 = require("@nestjs/common");
class ValueObject {
    set value(value) {
        // validate nullable values
        if (this.validationRules.nullable === false &&
            value === null &&
            !this.validationRules.default) {
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} must be defined, can not be null`);
        }
        // validate undefinable values
        if (this.validationRules.undefinable === false &&
            value === undefined &&
            !this.validationRules.default) {
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} must be defined, can not be undefined`);
        }
        if (((this.validationRules.nullable === false && value === null) ||
            (this.validationRules.undefinable === false && value === undefined)) &&
            this.validationRules.default)
            this._value = this.validationRules.default;
        else {
            this._value = value;
        }
    }
    get value() {
        return this._value;
    }
    constructor(dataValue, validationRules = {}, data = {}) {
        this.validationRules = {};
        this.data = {};
        // set default value
        let value = undefined;
        // check if dataValue has any property of DataValueObject,
        // to assign value to value or data variable
        if (dataValue &&
            typeof dataValue === 'object' &&
            ('haveToEncrypt' in dataValue || 'currentTimestamp' in dataValue || 'timezone' in dataValue)) {
            data = dataValue;
        }
        else {
            value = dataValue;
        }
        // merge additional data for customize behavior value object
        this.data = Object.assign({}, this.data, data);
        // first get validationRules value to be used in value accessors methods
        this.validationRules = validationRules;
        // second call to accessor value method
        // Attention!! this call has to be the last, is the bootstrap for run validations in nested classes
        this.value = value;
    }
}
exports.ValueObject = ValueObject;
//# sourceMappingURL=value-object.js.map