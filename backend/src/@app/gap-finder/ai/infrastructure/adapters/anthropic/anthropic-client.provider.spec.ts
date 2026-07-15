import { Logger } from '@nestjs/common';
import { anthropicClientProvider } from './anthropic-client.provider';

describe('anthropicClientProvider (F6 fix — boot warn on absent key)', () => {
  it('warns at factory time (inert mode) when ANTHROPIC_API_KEY is absent — misconfig is visible at boot, not only on first call', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const configService = { get: jest.fn().mockReturnValue('') };

    (anthropicClientProvider.useFactory as (configService: unknown) => unknown)(configService);

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('ANTHROPIC_API_KEY'));
    warnSpy.mockRestore();
  });

  it('does NOT warn when ANTHROPIC_API_KEY is configured', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const configService = { get: jest.fn().mockReturnValue('sk-ant-real-key') };

    (anthropicClientProvider.useFactory as (configService: unknown) => unknown)(configService);

    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
