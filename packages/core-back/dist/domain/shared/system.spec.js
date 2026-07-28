"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const system_1 = require("./system");
describe('System', () => {
    const originalEnv = { ...process.env };
    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(common_1.Logger, 'log').mockImplementation();
        jest.spyOn(process, 'memoryUsage').mockReturnValue({
            heapUsed: 50 * 1024 * 1024, // 50 MB
            heapTotal: 100 * 1024 * 1024, // 100 MB
            rss: 150 * 1024 * 1024, // 150 MB
            external: 0,
            arrayBuffers: 0,
        });
    });
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        process.env = { ...originalEnv };
    });
    describe('memoryWatcher', () => {
        test('should return a NodeJS.Timeout handle', () => {
            const handle = system_1.System.memoryWatcher();
            expect(handle).toBeDefined();
            clearInterval(handle);
        });
        test('should use APP_HEALTH_SECONDS_MEMORY_CHECK as interval in seconds', () => {
            process.env.APP_HEALTH_SECONDS_MEMORY_CHECK = '10';
            const handle = system_1.System.memoryWatcher();
            // no logs before interval elapses
            jest.advanceTimersByTime(9_999);
            expect(common_1.Logger.log).not.toHaveBeenCalled();
            // logs after 10 s
            jest.advanceTimersByTime(1);
            expect(common_1.Logger.log).toHaveBeenCalled();
            clearInterval(handle);
        });
        test('should default to 300 seconds when env var is not set', () => {
            delete process.env.APP_HEALTH_SECONDS_MEMORY_CHECK;
            const handle = system_1.System.memoryWatcher();
            jest.advanceTimersByTime(299_999);
            expect(common_1.Logger.log).not.toHaveBeenCalled();
            jest.advanceTimersByTime(1);
            expect(common_1.Logger.log).toHaveBeenCalled();
            clearInterval(handle);
        });
        test('should default to 300 seconds when env var is "0"', () => {
            process.env.APP_HEALTH_SECONDS_MEMORY_CHECK = '0';
            const handle = system_1.System.memoryWatcher();
            jest.advanceTimersByTime(299_999);
            expect(common_1.Logger.log).not.toHaveBeenCalled();
            jest.advanceTimersByTime(1);
            expect(common_1.Logger.log).toHaveBeenCalled();
            clearInterval(handle);
        });
        test('should log heapUsed, heapTotal and rss in MB', () => {
            const handle = system_1.System.memoryWatcher();
            jest.advanceTimersByTime(300_000);
            expect(common_1.Logger.log).toHaveBeenCalledWith('50.00 MB', 'Memory Usage');
            expect(common_1.Logger.log).toHaveBeenCalledWith('100.00 MB', 'Memory Total');
            expect(common_1.Logger.log).toHaveBeenCalledWith('150.00 MB', 'Memory RSS');
            clearInterval(handle);
        });
        test('should log on every interval tick', () => {
            process.env.APP_HEALTH_SECONDS_MEMORY_CHECK = '5';
            const handle = system_1.System.memoryWatcher();
            jest.advanceTimersByTime(5_000);
            expect(common_1.Logger.log).toHaveBeenCalledTimes(3); // 3 metrics per tick
            jest.advanceTimersByTime(5_000);
            expect(common_1.Logger.log).toHaveBeenCalledTimes(6); // 2 ticks × 3 metrics
            clearInterval(handle);
        });
        test('should format fractional MB values to two decimal places', () => {
            jest.spyOn(process, 'memoryUsage').mockReturnValue({
                heapUsed: 33.33 * 1024 * 1024,
                heapTotal: 66.67 * 1024 * 1024,
                rss: 99.99 * 1024 * 1024,
                external: 0,
                arrayBuffers: 0,
            });
            const handle = system_1.System.memoryWatcher();
            jest.advanceTimersByTime(300_000);
            expect(common_1.Logger.log).toHaveBeenCalledWith('33.33 MB', 'Memory Usage');
            expect(common_1.Logger.log).toHaveBeenCalledWith('66.67 MB', 'Memory Total');
            expect(common_1.Logger.log).toHaveBeenCalledWith('99.99 MB', 'Memory RSS');
            clearInterval(handle);
        });
    });
});
//# sourceMappingURL=system.spec.js.map