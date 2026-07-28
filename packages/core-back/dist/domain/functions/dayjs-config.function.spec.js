"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const dayjs_config_function_1 = require("./dayjs-config.function");
describe('setTimeZoneApplication', () => {
    let configService;
    let dayjs;
    const originalTZ = process.env.TZ;
    beforeEach(() => {
        configService = {
            get: jest.fn(),
        };
        dayjs = Object.assign(jest.fn(() => ({ tz: jest.fn(() => true) })), {
            tz: { setDefault: jest.fn() },
        });
    });
    afterEach(() => {
        process.env.TZ = originalTZ;
    });
    test('throws InternalServerErrorException when APP_TIMEZONE is not defined', () => {
        configService.get.mockReturnValue(undefined);
        expect(() => (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs)).toThrow(common_1.InternalServerErrorException);
        expect(() => (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs)).toThrow('APP_TIMEZONE variable is not defined in environment file');
    });
    test('throws InternalServerErrorException when APP_TIMEZONE is empty string', () => {
        configService.get.mockReturnValue('');
        expect(() => (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs)).toThrow(common_1.InternalServerErrorException);
    });
    test('throws InternalServerErrorException when APP_TIMEZONE is invalid', () => {
        configService.get.mockReturnValue('Invalid/Timezone');
        dayjs.mockReturnValue({ tz: jest.fn(() => null) });
        expect(() => (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs)).toThrow(common_1.InternalServerErrorException);
        expect(() => (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs)).toThrow('APP_TIMEZONE environment value has an incorrect value: Invalid/Timezone');
    });
    test('sets process.env.TZ with valid timezone', () => {
        configService.get.mockReturnValue('Europe/Madrid');
        dayjs.mockReturnValue({ tz: jest.fn(() => true) });
        (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs);
        expect(process.env.TZ).toBe('Europe/Madrid');
    });
    test('calls dayjs.tz.setDefault with the configured timezone', () => {
        configService.get.mockReturnValue('America/New_York');
        dayjs.mockReturnValue({ tz: jest.fn(() => true) });
        (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs);
        expect(dayjs.tz.setDefault).toHaveBeenCalledWith('America/New_York');
    });
    test('validates timezone by calling dayjs().tz() with the value', () => {
        const tzMock = jest.fn(() => true);
        configService.get.mockReturnValue('UTC');
        dayjs.mockReturnValue({ tz: tzMock });
        (0, dayjs_config_function_1.setTimeZoneApplication)(configService, dayjs);
        expect(tzMock).toHaveBeenCalledWith('UTC');
    });
});
//# sourceMappingURL=dayjs-config.function.spec.js.map