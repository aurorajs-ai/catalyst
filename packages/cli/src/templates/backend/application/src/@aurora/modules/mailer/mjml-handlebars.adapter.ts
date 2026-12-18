import type { MailerOptions, TemplateAdapter, TemplateAdapterConfig } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';
import type { HelperDeclareSpec } from 'handlebars';
import mjml2html from 'mjml';

interface CompiledMail {
  // Empty until Handlebars fills it.
  data: { html?: string };
}

/**
 * Renders an MJML template written with Handlebars: Handlebars fills the template, then MJML turns
 * it into HTML. Same behavior as the mailer's `MjmlAdapter('handlebars', …)`.
 *
 * Not the mailer's `MjmlAdapter`: in @nestjs-modules/mailer 4.0.0 its module imports the Pug and
 * EJS adapters at load time, so it fails with `Cannot find module 'pug'` when only Handlebars is
 * installed (the engines are optional peers since 3.0).
 */
export class MjmlHandlebarsAdapter implements TemplateAdapter {
  private readonly handlebars: HandlebarsAdapter;

  constructor(helpers?: HelperDeclareSpec, config?: TemplateAdapterConfig) {
    this.handlebars = new HandlebarsAdapter(helpers, config);
  }

  compile(mail: CompiledMail, callback: (error?: unknown) => void, options: MailerOptions): void {
    this.handlebars.compile(
      mail,
      (error?: unknown) => {
        if (error) {
          callback(error);
          return;
        }
        Promise.resolve(mjml2html(mail.data.html as string))
          .then((result) => {
            mail.data.html = result.html;
            callback();
          })
          .catch(callback);
      },
      options,
    );
  }
}
