import type { Mock } from 'vitest';
import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { setTimeZoneApplication } from './dayjs-config.function.js';

describe('setTimeZoneApplication', () => {
  let configService: ConfigService;
  let dayjs: any;
  const originalTZ = process.env.TZ;

  beforeEach(() => {
    configService = {
      get: vi.fn(),
    } as unknown as ConfigService;

    dayjs = Object.assign(
      vi.fn(() => ({ tz: vi.fn(() => true) })),
      {
        tz: { setDefault: vi.fn() },
      },
    );
  });

  afterEach(() => {
    process.env.TZ = originalTZ;
  });

  test('throws InternalServerErrorException when APP_TIMEZONE is not defined', () => {
    (configService.get as Mock).mockReturnValue(undefined);

    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      InternalServerErrorException,
    );
    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      'APP_TIMEZONE variable is not defined in environment file',
    );
  });

  test('throws InternalServerErrorException when APP_TIMEZONE is empty string', () => {
    (configService.get as Mock).mockReturnValue('');

    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      InternalServerErrorException,
    );
  });

  test('throws InternalServerErrorException when APP_TIMEZONE is invalid', () => {
    (configService.get as Mock).mockReturnValue('Invalid/Timezone');
    dayjs.mockReturnValue({ tz: vi.fn(() => null) });

    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      InternalServerErrorException,
    );
    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      'APP_TIMEZONE environment value has an incorrect value: Invalid/Timezone',
    );
  });

  test('sets process.env.TZ with valid timezone', () => {
    (configService.get as Mock).mockReturnValue('Europe/Madrid');
    dayjs.mockReturnValue({ tz: vi.fn(() => true) });

    setTimeZoneApplication(configService, dayjs);

    expect(process.env.TZ).toBe('Europe/Madrid');
  });

  test('calls dayjs.tz.setDefault with the configured timezone', () => {
    (configService.get as Mock).mockReturnValue('America/New_York');
    dayjs.mockReturnValue({ tz: vi.fn(() => true) });

    setTimeZoneApplication(configService, dayjs);

    expect(dayjs.tz.setDefault).toHaveBeenCalledWith('America/New_York');
  });

  test('validates timezone by calling dayjs().tz() with the value', () => {
    const tzMock = vi.fn(() => true);
    (configService.get as Mock).mockReturnValue('UTC');
    dayjs.mockReturnValue({ tz: tzMock });

    setTimeZoneApplication(configService, dayjs);

    expect(tzMock).toHaveBeenCalledWith('UTC');
  });
});
