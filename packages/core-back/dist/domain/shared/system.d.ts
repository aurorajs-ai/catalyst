/**
 * Utility class for system-level monitoring tasks.
 * Provides helpers to observe runtime health metrics such as memory consumption.
 */
export declare class System {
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
    static memoryWatcher(): NodeJS.Timeout;
}
//# sourceMappingURL=system.d.ts.map