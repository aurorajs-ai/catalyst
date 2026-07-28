"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdValueObject = void 0;
const common_1 = require("@nestjs/common");
const string_value_object_1 = require("./string.value-object");
class IdValueObject extends string_value_object_1.StringValueObject {
    set value(value) {
        // null, undefined and length validation checked in StringValueObject
        if (value && value.length !== 21)
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has value: ${value}, not allowed for id, has length: ${value.length}`);
        super.value = value;
    }
    get value() {
        return super.value;
    }
}
exports.IdValueObject = IdValueObject;
//# sourceMappingURL=id.value-object.js.map