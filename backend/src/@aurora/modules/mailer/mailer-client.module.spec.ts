/**
 * Unit test for MailerCLientModule wiring.
 *
 * Tests what is realistically unit-testable (per design D5):
 * (a) Disabled path: forRootAsync() returns a bare module with no imports when MAILER_ENABLED !== 'true'.
 * (b) Enabled path: forRootAsync() includes imports (MailerModule + I18nModule).
 * (c) Adapter type: the useFactory builds a config whose template.adapter is a MjmlHandlebarsAdapter instance.
 * (d) t helper: the t helper is a callable function that delegates to I18nService.t.
 *
 * Strategy: mock @nestjs-modules/mailer and nestjs-i18n so their module bootstrapping
 * does NOT run. We intercept the useFactory from the MailerModule.forRootAsync call
 * to test the adapter config in isolation.
 */

import { DynamicModule } from '@nestjs/common';
import { MjmlHandlebarsAdapter } from './mjml-handlebars.adapter.js';

// Capture the factory that the module registers via MailerModule.forRootAsync.
// We set this variable inside the mock so the test can call the factory directly.
let capturedFactory: ((...args: unknown[]) => unknown) | undefined;

vi.mock('@nestjs-modules/mailer', () => {
  return {
    MailerModule: {
      forRootAsync: vi.fn((opts: { useFactory?: (...args: unknown[]) => unknown }) => {
        if (opts?.useFactory) {
          capturedFactory = opts.useFactory;
        }
        return { module: class MockMailerModule {}, providers: [] };
      }),
    },
  };
});

vi.mock('nestjs-i18n', () => {
  const AcceptLanguageResolver = class {};
  const QueryResolver = class {};
  const I18nModule = {
    forRoot: vi.fn(() => ({ module: class MockI18nModule {} })),
  };
  return { AcceptLanguageResolver, QueryResolver, I18nModule, I18nService: class {} };
});

vi.mock('@config/mailer/index.js', () => ({
  MailerTransportModule: class MockMailerTransportModule {},
}));

// Import the module under test AFTER the mocks are registered by vi.mock() (which is hoisted).
// A dynamic import, not a static one: `require('./x')` (no extension) does not resolve a
// TypeScript file under Vitest — its require shim only tries the Node CJS extensions
// (.js/.json/.node), not .ts, unlike ts-jest's moduleFileExtensions. Top-level await is
// legal here because Vitest evaluates spec files as ES modules.
const { MailerCLientModule } = (await import('./mailer-client.module.js')) as {
  MailerCLientModule: { forRootAsync: () => DynamicModule };
};

describe('MailerCLientModule.forRootAsync()', () => {
  const ORIGINAL_MAILER_ENABLED = process.env.MAILER_ENABLED;

  beforeEach(() => {
    capturedFactory = undefined;
    vi.clearAllMocks();
  });

  afterAll(() => {
    if (ORIGINAL_MAILER_ENABLED === undefined) {
      delete process.env.MAILER_ENABLED;
    } else {
      process.env.MAILER_ENABLED = ORIGINAL_MAILER_ENABLED;
    }
  });

  // ─── Disabled path ──────────────────────────────────────────────────────────

  describe('disabled path (MAILER_ENABLED !== "true")', () => {
    it('returns a bare dynamic module with no imports when MAILER_ENABLED is unset', () => {
      delete process.env.MAILER_ENABLED;

      const mod = MailerCLientModule.forRootAsync();

      expect(mod.module).toBe(MailerCLientModule);
      expect(mod.imports).toBeUndefined();
    });

    it('returns a bare dynamic module with no imports when MAILER_ENABLED is "false"', () => {
      process.env.MAILER_ENABLED = 'false';

      const mod = MailerCLientModule.forRootAsync();

      expect(mod.module).toBe(MailerCLientModule);
      expect(mod.imports).toBeUndefined();
    });
  });

  // ─── Enabled path ───────────────────────────────────────────────────────────

  describe('enabled path (MAILER_ENABLED === "true")', () => {
    beforeEach(() => {
      process.env.MAILER_ENABLED = 'true';
    });

    afterEach(() => {
      delete process.env.MAILER_ENABLED;
    });

    it('returns a dynamic module with imports when the mailer is enabled', () => {
      const mod = MailerCLientModule.forRootAsync();

      expect(mod.module).toBe(MailerCLientModule);
      expect(Array.isArray(mod.imports)).toBe(true);
      expect((mod.imports as unknown[]).length).toBeGreaterThan(0);
    });

    it('configures the template adapter as an instance of MjmlHandlebarsAdapter, not HandlebarsAdapter', () => {
      MailerCLientModule.forRootAsync(); // triggers capturedFactory capture via the mock

      expect(capturedFactory).toBeDefined();

      const mockConfigService = { get: vi.fn().mockReturnValue('noreply@example.com') };
      const mockI18nService = { t: vi.fn((key: string) => key) };
      const mockMailerTransportService = {
        getTransport: vi.fn().mockReturnValue({ host: 'smtp.example.com' }),
      };

      const config = capturedFactory(
        mockConfigService,
        mockI18nService,
        mockMailerTransportService,
      ) as { template: { adapter: unknown } };

      const adapter = config?.template?.adapter;

      // (b) The adapter MUST be an instance of MjmlHandlebarsAdapter, NOT a bare HandlebarsAdapter.
      expect(adapter).toBeInstanceOf(MjmlHandlebarsAdapter);
    });

    // CSS inlining is MJML's job: the wrapped Handlebars adapter must not inline it a second time.
    // Read from the adapter the factory built, not from a value the test passes.
    it('builds the adapter with the wrapped-engine CSS inlining disabled', () => {
      MailerCLientModule.forRootAsync();

      const config = capturedFactory(
        { get: vi.fn().mockReturnValue('noreply@example.com') },
        { t: vi.fn() },
        { getTransport: vi.fn().mockReturnValue({ host: 'smtp.example.com' }) },
      ) as { template: { adapter: { handlebars: { config: { inlineCssEnabled: boolean } } } } };

      expect(config.template.adapter.handlebars.config.inlineCssEnabled).toBe(false);
    });

    it('invokes the wired t helper (backed by I18nService) when a template renders {{t}}', async () => {
      MailerCLientModule.forRootAsync();

      expect(capturedFactory).toBeDefined();

      const i18nSpy = vi.fn((_key: string, _opts?: unknown) => 'TRANSLATED');
      const config = capturedFactory(
        { get: vi.fn().mockReturnValue('noreply@example.com') },
        { t: i18nSpy },
        { getTransport: vi.fn().mockReturnValue({ host: 'smtp.example.com' }) },
      ) as { template: { adapter: MjmlHandlebarsAdapter; dir: string } };

      const mail: { data: { template: string; context: Record<string, unknown>; html?: string } } =
        {
          data: {
            template: 'forgot-password.mjml',
            context: {
              username: 'alice',
              email: 'alice@example.com',
              resetLink: 'https://x.example.com/reset',
              validHours: 24,
            },
          },
        };

      // MjmlHandlebarsAdapter.compile() takes a Node-style (err, ...) callback, not a Promise — wrapped
      // here rather than using the test's own `done` parameter: Vitest 4 removed that legacy
      // Mocha-style API ("done() callback is deprecated, use promise instead").
      await new Promise<void>((resolve, reject) => {
        config.template.adapter.compile(
          mail,
          (err?: unknown) => {
            try {
              expect(err).toBeFalsy();
              // The wired i18nSpy (the REAL I18nService mock) must have been invoked by the template.
              expect(i18nSpy).toHaveBeenCalledWith(
                'iam.PasswordRecovery',
                expect.objectContaining({ lang: 'en' }),
              );
              resolve();
            } catch (e) {
              reject(e as Error);
            }
          },
          { template: { dir: config.template.dir } },
        );
      });
    });
  });
});
