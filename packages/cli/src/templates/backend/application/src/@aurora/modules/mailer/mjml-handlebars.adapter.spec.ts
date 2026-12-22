import type { MailerOptions } from '@nestjs-modules/mailer';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MjmlHandlebarsAdapter } from './mjml-handlebars.adapter.js';

const templateDir = join(import.meta.dirname, '..', '..', '..', 'assets', 'email', 'templates');

const compile = (
  adapter: MjmlHandlebarsAdapter,
  template: string,
  context: Record<string, unknown>,
  dir = templateDir,
): Promise<string> => {
  const mail = { data: { template, context, html: undefined as unknown as string } };
  const options: MailerOptions = { template: { dir, options: { strict: true } } };

  return new Promise((resolve, reject) => {
    adapter.compile(
      mail,
      (error?: unknown) => (error ? reject(error) : resolve(mail.data.html)),
      options,
    );
  });
};

describe('MjmlHandlebarsAdapter', () => {
  it('renders a Handlebars MJML template to HTML', async () => {
    const adapter = new MjmlHandlebarsAdapter(
      { t: (key: string) => `[${key}]` },
      { inlineCssEnabled: false },
    );

    const html = await compile(adapter, 'forgot-password.mjml', {
      lang: 'en',
      resetLink: 'https://app.example.com/auth/reset-password/token-1',
      username: 'ada',
      email: 'ada@example.com',
      validHours: 1,
    });

    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).not.toContain('<mjml>');
    expect(html).toContain('https://app.example.com/auth/reset-password/token-1');
    // The custom helper ran: the i18n key went through `t`.
    expect(html).toContain('[iam.PasswordRecovery]');
  });

  it('passes a template error to the callback', async () => {
    const adapter = new MjmlHandlebarsAdapter({}, { inlineCssEnabled: false });

    await expect(compile(adapter, 'missing-template.mjml', {})).rejects.toBeDefined();
  });

  it('passes an MJML syntax error to the callback', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mjml-'));
    try {
      await writeFile(join(dir, 'broken.mjml'), '<mjml><mj-body><mj-section></mj-body></mjml>');
      const adapter = new MjmlHandlebarsAdapter({}, { inlineCssEnabled: false });

      await expect(compile(adapter, 'broken.mjml', {}, dir)).rejects.toThrow(/broken\.mjml/);
    } finally {
      await rm(dir, { recursive: true });
    }
  });
});
