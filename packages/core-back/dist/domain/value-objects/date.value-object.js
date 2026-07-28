"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DateValueObject = void 0;
const common_1 = require("@nestjs/common");
const dayjs_1 = __importDefault(require("dayjs"));
const timezone_1 = __importDefault(require("dayjs/plugin/timezone"));
const utc_1 = __importDefault(require("dayjs/plugin/utc"));
const shared_1 = require("../shared");
const string_value_object_1 = require("./string.value-object");
dayjs_1.default.extend(utc_1.default);
dayjs_1.default.extend(timezone_1.default);
class DateValueObject extends string_value_object_1.StringValueObject {
    set value(value) {
        // if value is undefined, generate current date
        if ((value === undefined || value === null) && this.data.currentDate)
            value = shared_1.DateTime.nowDate();
        // first pass value to super to pass validations
        super.value = value;
        // avoid manage null and undefined values, return a invalid date string
        if (value === null || value === undefined)
            return;
        if (value !== null && value !== undefined && isNaN(new Date(value).getTime())) {
            throw new common_1.BadRequestException(`Value for ${this.validationRules.name} has to be a date value, value ${value} is a not valid date, format YYYY-MM-DD expected`);
        }
        if (this.data.addTimezone) {
            // create data with application timezone and transform to request timezone to be returned to client
            super.value = dayjs_1.default.tz(value, process.env.TZ).tz(this.data.addTimezone).format('YYYY-MM-DD');
        }
        else if (this.data.applyTimezone) {
            // create date with request timezone and transform to application timezone to be saved in database
            super.value = dayjs_1.default
                .tz(value, this.data.applyTimezone)
                .tz(process.env.TZ)
                .format('YYYY-MM-DD');
        }
        else {
            // crate value according to default timezone application
            super.value = (0, dayjs_1.default)(value, 'YYYY-MM-DD').format('YYYY-MM-DD');
        }
    }
    get value() {
        return super.value;
    }
}
exports.DateValueObject = DateValueObject;
//# sourceMappingURL=date.value-object.js.map