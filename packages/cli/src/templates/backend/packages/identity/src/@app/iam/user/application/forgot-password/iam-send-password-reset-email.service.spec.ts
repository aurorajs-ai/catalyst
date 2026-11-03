// Deep import for the same cycle reason as the service under test.
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { CoreGetFallbackLangService, CoreGetLangsService } from '@aurorajs.dev/core-back';
import { MailerService } from '@nestjs-modules/mailer';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nService } from 'nestjs-i18n';
import type { Mock } from 'vitest';
import { IamSendPasswordResetEmailService } from './iam-send-password-reset-email.service.js';

const FRONTEND_URL = 'https://app.example.com';
const TOKEN = 'tok_ABC-123_secret-value-43-chars-xxxxxxxxxxxxxx';
const LANG_ES = { id: 'lang-es', iso6392: 'es' };
const LANG_EN = { id: 'lang-en', iso6392: 'en' };

const buildInput = (overrides: Partial<{ langId: string | null; ttlMinutes: number }> = {}) => ({
  userId: 'user-1',
  accountId: 'account-1',
  langId: LANG_ES.id as string | null,
  email: 'ana@example.com',
  token: TOKEN,
  ttlMinutes: 90,
  ...overrides,
});

describe('IamSendPasswordResetEmailService', () => {
  let mailer: { sendMail: Mock };
  let i18n: { t: Mock };
  let langs: { get: Mock };
  let fallbackLang: { get: Mock };
  let config: { get: Mock };
  let findAccountById: { main: Mock };
  let loggerError: Mock;
  let service: IamSendPasswordResetEmailService;

  beforeEach(() => {
    mailer = { sendMail: vi.fn().mockResolvedValue(undefined) };
    i18n = { t: vi.fn((key: string, options: { lang: string }) => `${options.lang}|${key}`) };
    langs = { get: vi.fn().mockResolvedValue([LANG_ES, LANG_EN]) };
    fallbackLang = { get: vi.fn().mockResolvedValue(LANG_EN) };
    config = {
      get: vi.fn((key: string) =>
        key === 'OAUTH_SIGN_IN_FRONTEND_URL' ? FRONTEND_URL : undefined,
      ),
    };
    findAccountById = { main: vi.fn().mockResolvedValue({ id: 'account-1', username: 'ana.q' }) };
    loggerError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined) as Mock;

    service = new IamSendPasswordResetEmailService(
      mailer as unknown as MailerService,
      i18n as unknown as I18nService,
      langs as unknown as CoreGetLangsService,
      fallbackLang as unknown as CoreGetFallbackLangService,
      config as unknown as ConfigService,
      findAccountById as unknown as IamFindAccountByIdService,
    );
  });

  const sentOptions = () => mailer.sendMail.mock.calls[0][0];

  it('builds the link from the configured frontend URL and the token, never from the request', async () => {
    await service.send(buildInput());

    expect(sentOptions().context.resetLink).toBe(`${FRONTEND_URL}/auth/reset-password/${TOKEN}`);
    expect(sentOptions().to).toBe('ana@example.com');
  });

  it('renders the forgot-password template with the full context and the TTL in hours', async () => {
    await service.send(buildInput({ ttlMinutes: 90 }));

    expect(sentOptions().template).toBe('forgot-password.mjml');
    expect(sentOptions().subject).toBe('es|iam.PasswordRecovery');
    expect(sentOptions().context).toEqual({
      lang: 'es',
      resetLink: `${FRONTEND_URL}/auth/reset-password/${TOKEN}`,
      username: 'ana.q',
      email: 'ana@example.com',
      validHours: 1.5,
    });
  });

  it('reads the username from the stored account of the user', async () => {
    await service.send(buildInput());

    expect(findAccountById.main.mock.calls[0][0]).toBe('account-1');
  });

  it('uses the language of the user and the fallback language when langId is null or unknown', async () => {
    await service.send(buildInput({ langId: LANG_EN.id }));
    await service.send(buildInput({ langId: null }));
    await service.send(buildInput({ langId: 'lang-unknown' }));

    expect(mailer.sendMail.mock.calls.map(([options]) => options.context.lang)).toEqual([
      'en',
      'en',
      'en',
    ]);
    fallbackLang.get.mockResolvedValue(LANG_ES);
    await service.send(buildInput({ langId: null }));
    expect(mailer.sendMail.mock.calls[3][0].context.lang).toBe('es');
  });

  it('logs a send failure with the user id, never rejects, and never logs the token or the link', async () => {
    mailer.sendMail.mockRejectedValue(new Error('SMTP down'));

    await expect(service.send(buildInput())).resolves.toBeUndefined();

    expect(loggerError).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(loggerError.mock.calls);
    expect(logged).toContain('user-1');
    expect(logged).not.toContain(TOKEN);
    expect(logged).not.toContain('/auth/reset-password/');
  });
});
