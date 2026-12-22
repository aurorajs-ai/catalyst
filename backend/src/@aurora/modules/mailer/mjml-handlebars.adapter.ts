import type { MailerOptions, TemplateAdapter, TemplateAdapterConfig } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';
import type { HelperDeclareSpec } from 'handlebars';
import { Engine } from 'mrml';

interface CompiledMail {
  // Empty until Handlebars fills it.
  data: { html?: string; template?: string };
}

/**
 * Renders an MJML template written with Handlebars: Handlebars fills the template, then MJML turns
 * it into HTML.
 *
 * The MJML engine is `mrml`, not `mjml`: it has no dependencies, and those of `mjml` carry
 * vulnerabilities with no fix in the versions it accepts. It does not support
 * `<mj-style inline="inline">` (the CSS stays in the `<style>` tag) or `<mj-html-attributes>`: use
 * the attributes of each tag or `mj-class`.
 *
 * Not the mailer's `MjmlAdapter`: in @nestjs-modules/mailer 4.0.0 its module imports the Pug and
 * EJS adapters at load time, so it fails with `Cannot find module 'pug'` when only Handlebars is
 * installed (the engines are optional peers since 3.0).
 */
export class MjmlHandlebarsAdapter implements TemplateAdapter {
  private readonly handlebars: HandlebarsAdapter;
  private readonly mjml = new Engine();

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
        const result = this.mjml.toHtml(mail.data.html as string);
        if (result.type === 'error') {
          callback(new Error(`Invalid MJML in ${mail.data.template}: ${result.message}`));
          return;
        }
        mail.data.html = result.content;
        callback();
      },
      options,
    );
  }
}
