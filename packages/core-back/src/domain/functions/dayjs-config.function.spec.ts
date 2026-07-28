import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { setTimeZoneApplication } from './dayjs-config.function';

describe('setTimeZoneApplication', () => {
  let configService: ConfigService;
  let dayjs: any;
  const originalTZ = process.env.TZ;

  beforeEach(() => {
    configService = {
      get: jest.fn(),
    } as unknown as ConfigService;

    dayjs = Object.assign(
      jest.fn(() => ({ tz: jest.fn(() => true) })),
      {
        tz: { setDefault: jest.fn() },
      },
    );
  });

  afterEach(() => {
    process.env.TZ = originalTZ;
  });

  test('throws InternalServerErrorException when APP_TIMEZONE is not defined', () => {
    (configService.get as jest.Mock).mockReturnValue(undefined);

    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      InternalServerErrorException,
    );
    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      'APP_TIMEZONE variable is not defined in environment file',
    );
  });

  test('throws InternalServerErrorException when APP_TIMEZONE is empty string', () => {
    (configService.get as jest.Mock).mockReturnValue('');

    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      InternalServerErrorException,
    );
  });

  test('throws InternalServerErrorException when APP_TIMEZONE is invalid', () => {
    (configService.get as jest.Mock).mockReturnValue('Invalid/Timezone');
    dayjs.mockReturnValue({ tz: jest.fn(() => null) });

    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      InternalServerErrorException,
    );
    expect(() => setTimeZoneApplication(configService, dayjs)).toThrow(
      'APP_TIMEZONE environment value has an incorrect value: Invalid/Timezone',
    );
  });

  test('sets process.env.TZ with valid timezone', () => {
    (configService.get as jest.Mock).mockReturnValue('Europe/Madrid');
    dayjs.mockReturnValue({ tz: jest.fn(() => true) });

    setTimeZoneApplication(configService, dayjs);

    expect(process.env.TZ).toBe('Europe/Madrid');
  });

  test('calls dayjs.tz.setDefault with the configured timezone', () => {
    (configService.get as jest.Mock).mockReturnValue('America/New_York');
    dayjs.mockReturnValue({ tz: jest.fn(() => true) });

    setTimeZoneApplication(configService, dayjs);

    expect(dayjs.tz.setDefault).toHaveBeenCalledWith('America/New_York');
  });

  test('validates timezone by calling dayjs().tz() with the value', () => {
    const tzMock = jest.fn(() => true);
    (configService.get as jest.Mock).mockReturnValue('UTC');
    dayjs.mockReturnValue({ tz: tzMock });

    setTimeZoneApplication(configService, dayjs);

    expect(tzMock).toHaveBeenCalledWith('UTC');
  });
});
