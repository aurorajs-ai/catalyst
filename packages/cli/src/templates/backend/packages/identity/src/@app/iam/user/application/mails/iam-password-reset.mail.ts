import type { Mailable, MailableContent } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';

export interface IamPasswordResetMailData {
  // iso6392 of the recipient: a fact of the user, resolved by the sender.
  lang: string;
  resetLink: string;
  username: string;
  email: string;
  validHours: number;
}

/**
 * The password-reset mail. Sent by class: `mailerService.send(IamPasswordResetMail, { to, data })`.
 * No `idempotencyKey` is passed by the sender: every request mints a new link.
 */
@Injectable()
export class IamPasswordResetMail implements Mailable<IamPasswordResetMailData> {
  constructor(private readonly i18nService: I18nService) {}

  render(data: IamPasswordResetMailData): MailableContent {
    return {
      subject: this.i18nService.t('iam.PasswordRecovery', { lang: data.lang }),
      // The Handlebars adapter defaults a bare name to `.hbs`; the extension must be explicit.
      template: 'forgot-password.mjml',
      context: {
        lang: data.lang,
        resetLink: data.resetLink,
        username: data.username,
        email: data.email,
        validHours: data.validHours,
      },
    };
  }
}
