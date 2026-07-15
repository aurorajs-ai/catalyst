import { Logger } from '@nestjs/common';
import { openaiClientProvider } from './openai-client.provider';

describe('openaiClientProvider (F6 fix — boot warn on absent key)', () => {
  it('warns at factory time (inert mode) when OPENAI_API_KEY is absent — misconfig is visible at boot, not only on first call', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const configService = { get: jest.fn().mockReturnValue('') };

    (openaiClientProvider.useFactory as (configService: unknown) => unknown)(configService);

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('OPENAI_API_KEY'));
    warnSpy.mockRestore();
  });

  it('does NOT warn when OPENAI_API_KEY is configured', () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const configService = { get: jest.fn().mockReturnValue('sk-real-key') };

    (openaiClientProvider.useFactory as (configService: unknown) => unknown)(configService);

    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
