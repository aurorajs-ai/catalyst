"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.System = void 0;
const common_1 = require("@nestjs/common");
const node_process_1 = require("node:process");
/**
 * Utility class for system-level monitoring tasks.
 * Provides helpers to observe runtime health metrics such as memory consumption.
 */
class System {
    /**
     * Starts a periodic memory-usage logger that reports heap and RSS metrics
     * at a configurable interval.
     *
     * The interval is controlled by the `APP_HEALTH_SECONDS_MEMORY_CHECK`
     * environment variable (in seconds). Defaults to **300 s** (5 minutes)
     * when the variable is absent or zero.
     *
     * Logged metrics:
     * - **Memory Usage** — V8 heap memory currently in use (`heapUsed`).
     * - **Memory Total** — Total V8 heap allocated (`heapTotal`).
     * - **Memory RSS** — Resident Set Size, total memory allocated by the OS for the process.
     *
     * @returns The `NodeJS.Timeout` handle so the caller can clear the interval if needed.
     */
    static memoryWatcher() {
        return setInterval(() => {
            const memoryUsage = process.memoryUsage();
            common_1.Logger.log(`${(Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100).toFixed(2)} MB`, 'Memory Usage');
            common_1.Logger.log(`${(Math.round((memoryUsage.heapTotal / 1024 / 1024) * 100) / 100).toFixed(2)} MB`, 'Memory Total');
            common_1.Logger.log(`${(Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100).toFixed(2)} MB`, 'Memory RSS');
        }, (+node_process_1.env.APP_HEALTH_SECONDS_MEMORY_CHECK || 300) * 1000);
    }
}
exports.System = System;
//# sourceMappingURL=system.js.map