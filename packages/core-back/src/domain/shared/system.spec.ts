import { Logger } from '@nestjs/common';
import { System } from './system.js';

describe('System', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Logger, 'log').mockImplementation(() => undefined);
    vi.spyOn(process, 'memoryUsage').mockReturnValue({
      heapUsed: 50 * 1024 * 1024, // 50 MB
      heapTotal: 100 * 1024 * 1024, // 100 MB
      rss: 150 * 1024 * 1024, // 150 MB
      external: 0,
      arrayBuffers: 0,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    // Mutate process.env IN PLACE rather than reassigning it (`process.env = {...}`).
    // system.ts reads it via `import { env } from 'node:process'`; Node's own ESM/CJS
    // interop for this builtin exposes `env` as a live getter onto `process.env`, but a
    // REASSIGNMENT (not a mutation) of `process.env` breaks that binding under Vitest's
    // module graph, silently freezing the imported `env` at its pre-reassignment snapshot
    // for the rest of the file. A later test then reads a stale/undefined env var and
    // System.memoryWatcher() falls back to its 300s default instead of the requested one.
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) delete process.env[key];
    }
    Object.assign(process.env, originalEnv);
  });

  describe('memoryWatcher', () => {
    test('should return a NodeJS.Timeout handle', () => {
      const handle = System.memoryWatcher();
      expect(handle).toBeDefined();
      clearInterval(handle);
    });

    test('should use APP_HEALTH_SECONDS_MEMORY_CHECK as interval in seconds', () => {
      process.env.APP_HEALTH_SECONDS_MEMORY_CHECK = '10';
      const handle = System.memoryWatcher();

      // no logs before interval elapses
      vi.advanceTimersByTime(9_999);
      expect(Logger.log).not.toHaveBeenCalled();

      // logs after 10 s
      vi.advanceTimersByTime(1);
      expect(Logger.log).toHaveBeenCalled();

      clearInterval(handle);
    });

    test('should default to 300 seconds when env var is not set', () => {
      delete process.env.APP_HEALTH_SECONDS_MEMORY_CHECK;
      const handle = System.memoryWatcher();

      vi.advanceTimersByTime(299_999);
      expect(Logger.log).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(Logger.log).toHaveBeenCalled();

      clearInterval(handle);
    });

    test('should default to 300 seconds when env var is "0"', () => {
      process.env.APP_HEALTH_SECONDS_MEMORY_CHECK = '0';
      const handle = System.memoryWatcher();

      vi.advanceTimersByTime(299_999);
      expect(Logger.log).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(Logger.log).toHaveBeenCalled();

      clearInterval(handle);
    });

    test('should log heapUsed, heapTotal and rss in MB', () => {
      const handle = System.memoryWatcher();
      vi.advanceTimersByTime(300_000);

      expect(Logger.log).toHaveBeenCalledWith('50.00 MB', 'Memory Usage');
      expect(Logger.log).toHaveBeenCalledWith('100.00 MB', 'Memory Total');
      expect(Logger.log).toHaveBeenCalledWith('150.00 MB', 'Memory RSS');

      clearInterval(handle);
    });

    test('should log on every interval tick', () => {
      process.env.APP_HEALTH_SECONDS_MEMORY_CHECK = '5';
      const handle = System.memoryWatcher();

      vi.advanceTimersByTime(5_000);
      expect(Logger.log).toHaveBeenCalledTimes(3); // 3 metrics per tick

      vi.advanceTimersByTime(5_000);
      expect(Logger.log).toHaveBeenCalledTimes(6); // 2 ticks × 3 metrics

      clearInterval(handle);
    });

    test('should format fractional MB values to two decimal places', () => {
      vi.spyOn(process, 'memoryUsage').mockReturnValue({
        heapUsed: 33.33 * 1024 * 1024,
        heapTotal: 66.67 * 1024 * 1024,
        rss: 99.99 * 1024 * 1024,
        external: 0,
        arrayBuffers: 0,
      });

      const handle = System.memoryWatcher();
      vi.advanceTimersByTime(300_000);

      expect(Logger.log).toHaveBeenCalledWith('33.33 MB', 'Memory Usage');
      expect(Logger.log).toHaveBeenCalledWith('66.67 MB', 'Memory Total');
      expect(Logger.log).toHaveBeenCalledWith('99.99 MB', 'Memory RSS');

      clearInterval(handle);
    });
  });
});
