import { ToolsKeyValueTypeEnum } from '@api/graphql';
import { Logger } from '@nestjs/common';
import { buildCronStampKeys, stampCronRun } from './gap-finder-cron-stamp';

describe('buildCronStampKeys', () => {
  it('builds the lastRunAt/lastResult dot-notation keys under the gapFinder.cron.<job> prefix', () => {
    expect(buildCronStampKeys('sourceHealthcheck')).toEqual({
      lastRunAtKey: 'gapFinder.cron.sourceHealthcheck.lastRunAt',
      lastResultKey: 'gapFinder.cron.sourceHealthcheck.lastResult',
    });
  });

  it('every key stays under the 64-char limit (design D4)', () => {
    const jobs = ['surveillance', 'shadowReview', 'sourceHealthcheck', 'studyRunJanitor'];
    for (const job of jobs) {
      const { lastRunAtKey, lastResultKey } = buildCronStampKeys(job);
      expect(lastRunAtKey.length).toBeLessThanOrEqual(64);
      expect(lastResultKey.length).toBeLessThanOrEqual(64);
    }
  });
});

describe('stampCronRun', () => {
  const NOW = new Date('2026-07-14T12:00:00.000Z');
  let keyValueConfig: { setKeyValue: jest.Mock };
  let logger: Logger;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW);
    keyValueConfig = { setKeyValue: jest.fn().mockResolvedValue(undefined) };
    logger = new Logger('test');
    jest.spyOn(logger, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('writes lastRunAt (TIMESTAMP) and lastResult (STRING) on a finished run', async () => {
    await stampCronRun(keyValueConfig as any, 'surveillance', 'ok: 2 alerted', logger);

    expect(keyValueConfig.setKeyValue).toHaveBeenCalledWith(
      'gapFinder.cron.surveillance.lastRunAt',
      NOW.toISOString(),
      ToolsKeyValueTypeEnum.TIMESTAMP,
    );
    expect(keyValueConfig.setKeyValue).toHaveBeenCalledWith(
      'gapFinder.cron.surveillance.lastResult',
      'ok: 2 alerted',
      ToolsKeyValueTypeEnum.STRING,
    );
  });

  it('a setKeyValue failure is logged and does NOT throw (never aborts the cron)', async () => {
    keyValueConfig.setKeyValue.mockRejectedValue(new Error('key-value down'));

    await expect(
      stampCronRun(keyValueConfig as any, 'surveillance', 'error: boom', logger),
    ).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalled();
  });
});
