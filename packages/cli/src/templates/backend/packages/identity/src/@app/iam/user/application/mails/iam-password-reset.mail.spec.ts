import { Test } from '@nestjs/testing';
import { I18nService } from 'nestjs-i18n';
import { IamUserServices } from '../../index.js';
import { IamPasswordResetMail } from './iam-password-reset.mail.js';

describe('IamPasswordResetMail', () => {
  const i18n = { t: vi.fn((key: string, options: { lang: string }) => `${options.lang}|${key}`) };
  const mail = new IamPasswordResetMail(i18n as unknown as I18nService);
  const data = {
    lang: 'es',
    resetLink: 'https://app.example.com/auth/reset-password/tok',
    username: 'ana.q',
    email: 'ana@example.com',
    validHours: 24,
  };

  it('renders the subject translated in the language of the data', () => {
    const { subject } = mail.render(data);

    expect(subject).toBe('es|iam.PasswordRecovery');
    expect(i18n.t).toHaveBeenCalledWith('iam.PasswordRecovery', { lang: 'es' });
  });

  it('renders the forgot-password template with an explicit extension and the full context', () => {
    const { template, context } = mail.render(data);

    expect(template).toBe('forgot-password.mjml');
    expect(context).toEqual({
      lang: 'es',
      resetLink: 'https://app.example.com/auth/reset-password/tok',
      username: 'ana.q',
      email: 'ana@example.com',
      validHours: 24,
    });
  });

  // A mail class is registered as a provider so a missing dependency fails the boot, not the
  // first send.
  it('fails to compile, naming the mail class and the dependency, when I18nService is not provided', async () => {
    await expect(
      Test.createTestingModule({ providers: [IamPasswordResetMail] }).compile(),
    ).rejects.toThrow(/IamPasswordResetMail[\s\S]*I18nService/);
  });

  it('compiles once I18nService is provided', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [IamPasswordResetMail, { provide: I18nService, useValue: { t: vi.fn() } }],
    }).compile();

    expect(moduleRef.get(IamPasswordResetMail)).toBeInstanceOf(IamPasswordResetMail);
  });

  // Mailer 4 would build an unregistered class at the first send, so only this registration makes
  // a missing dependency fail the boot.
  it('is registered as a provider of the iam user composition root', () => {
    expect(IamUserServices).toContain(IamPasswordResetMail);
  });
});
