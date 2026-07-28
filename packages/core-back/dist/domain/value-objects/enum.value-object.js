"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnumValueObject = void 0;
const common_1 = require("@nestjs/common");
const string_value_object_1 = require("./string.value-object");
class EnumValueObject extends string_value_object_1.StringValueObject {
    set value(value) {
        if (value && !this.validationRules.enumOptions.includes(value))
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has to be any of this options: ${this.validationRules.enumOptions.join(', ')}`);
        super.value = value;
    }
    get value() {
        return super.value;
    }
}
exports.EnumValueObject = EnumValueObject;
//# sourceMappingURL=enum.value-object.js.map