"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UuidValueObject = void 0;
const common_1 = require("@nestjs/common");
const shared_1 = require("../shared");
const string_value_object_1 = require("./string.value-object");
class UuidValueObject extends string_value_object_1.StringValueObject {
    set value(value) {
        // null, undefined and length validation checked in StringValueObject
        if (value && value.length === 36 && !shared_1.Uuid.validate(value))
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has value: ${value}, not allowed for uuid`);
        super.value = value;
    }
    get value() {
        return super.value;
    }
}
exports.UuidValueObject = UuidValueObject;
//# sourceMappingURL=uuid.value-object.js.map