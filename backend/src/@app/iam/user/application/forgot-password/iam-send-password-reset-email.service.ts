// Deep import, NOT the '@app/iam/account' barrel: the account barrel imports the user barrel
// (IamChangePasswordMeAccountHandler), so entering it from here would close an import cycle whose
// only symptom is an undefined provider at real AppModule boot.
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { CoreGetFallbackLangService, CoreGetLangsService } from '@aurorajs.dev/core-back';
import { MailerService } from '@nestjs-modules/mailer';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nService } from 'nestjs-i18n';

export interface IamSendPasswordResetEmailInput {
  userId: string;
  accountId: string;
  langId: string | null;
  email: string;
  token: string;
  ttlMinutes: number;
}

/**
 * Emails the password-reset link. Never rejects: the caller answers the HTTP request without
 * waiting for it, and a delivery failure must not be visible to the client (non-enumeration).
 * The link origin comes only from server configuration. A failure is logged with the user id
 * alone — the token and the link are credentials and never reach a log.
 */
@Injectable()
export class IamSendPasswordResetEmailService {
  private readonly logger = new Logger(IamSendPasswordResetEmailService.name);

  constructor(
    private readonly mailerService: MailerService,
    private readonly i18nService: I18nService,
    private readonly getLangsService: CoreGetLangsService,
    private readonly getFallbackLangService: CoreGetFallbackLangService,
    private readonly configService: ConfigService,
    private readonly findAccountByIdService: IamFindAccountByIdService,
  ) {}

  async send({
    userId,
    accountId,
    langId,
    email,
    token,
    ttlMinutes,
  }: IamSendPasswordResetEmailInput): Promise<void> {
    try {
      const account = await this.findAccountByIdService.main(accountId);
      const langs = await this.getLangsService.get<{ id: string; iso6392: string }>();
      const fallbackLang = await this.getFallbackLangService.get<{ iso6392: string }>();
      const lang =
        langs.find((candidate) => candidate.id === langId)?.iso6392 ?? fallbackLang.iso6392;

      const frontendUrl = this.configService.get<string>(
        'OAUTH_SIGN_IN_FRONTEND_URL',
        'http://localhost:4200',
      );

      await this.mailerService.sendMail({
        to: email,
        subject: this.i18nService.t('iam.PasswordRecovery', { lang }),
        // The Handlebars adapter defaults a bare name to `.hbs`; the extension must be explicit.
        template: 'forgot-password.mjml',
        context: {
          lang,
          resetLink: `${frontendUrl}/auth/reset-password/${token}`,
          username: account.username,
          email,
          validHours: ttlMinutes / 60,
        },
      });
    } catch (error) {
      this.logger.error(
        `Password reset email was not delivered for user ${userId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
