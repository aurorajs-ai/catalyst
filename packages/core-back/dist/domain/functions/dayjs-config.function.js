"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setTimeZoneApplication = setTimeZoneApplication;
const common_1 = require("@nestjs/common");
function setTimeZoneApplication(configService, dayjs) {
    // check that exist timezone in environment file
    if (!configService.get('APP_TIMEZONE'))
        throw new common_1.InternalServerErrorException('APP_TIMEZONE variable is not defined in environment file');
    // check valid timezone in environment file
    if (!dayjs().tz(configService.get('APP_TIMEZONE')))
        throw new common_1.InternalServerErrorException(`APP_TIMEZONE environment value has an incorrect value: ${configService.get('APP_TIMEZONE')}`);
    // set data source timezone for application
    process.env.TZ = configService.get('APP_TIMEZONE');
    // set timezone, this timezone will be used for:
    // - create data in application scope, (createdAt, updatedAt, deletedAt, etc.)
    // - default timezone for dates received, if has not defined X-Timezone header
    // - data will be returned with this timezone, if has not defined X-Timezone header
    dayjs.tz.setDefault(process.env.TZ);
}
//# sourceMappingURL=dayjs-config.function.js.map