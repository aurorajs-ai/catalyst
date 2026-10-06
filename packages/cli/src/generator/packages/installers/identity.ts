import type { PackageInstallerContext } from '../package-installer.js';

import {
  ensureBridgesProvidersExports,
  formatWorkspaceFiles,
  removeLocalAuthenticationDefaults,
  restoreAuthGuards,
  runGraphqlTypes,
  setEnvValue,
  wireBridgesModule,
  wireIdentityDrizzle,
  wireToolsBackend,
} from '../package-helpers.js';

/**
 * Identity (IAM + OAuth + Tools) package installer.
 *
 * Runs after the `iam`, `o-auth` and `tools` template trees have been copied by
 * the meta-package dispatch in `addBackPackage`. Responsible for:
 *
 * 1. Installing the union of runtime dependencies.
 * 2. Wiring `@bridges/bridges.module.ts` to the golden-reference shape.
 * 3. Extending the `@bridges/providers/index.ts` barrel with the seven identity bridges.
 * 4. Undoing the no-IAM defaults the application packager wrote: the disabled guards of
 *    `@aurora/decorators/auth.decorator.ts` and the local `ACCOUNT_LOADER` /
 *    `ACCESS_TOKEN_STATE_READER` bindings of `AuthenticationModule`. Any unexpected state fails
 *    naming the file (a silent skip would ship open endpoints).
 * 5. Wiring `tools` through `wireToolsBackend`, the function the `tools` installer also runs
 *    (`o-auth` reads the `tools` key-value store at runtime).
 * 6. Registering `iam` and `o-auth` in both Drizzle aggregators and declaring their three cross-BC relations.
 * 7. Formatting the touched files with the consumer's own Prettier (so
 *    eslint-plugin-prettier/recommended passes without further changes).
 * 8. Setting `OAUTH_STRATEGY=local-provider` in `.env`.
 * 9. Running GraphQL typings regeneration last (D6).
 *
 * MUST NOT auto-run `catalyst keys`, `pnpm db:generate` or any seeder.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print
 * it AFTER `spinner.succeed()`, keeping spinner output clean.
 */
export default async function install(
  ctx: PackageInstallerContext,
): Promise<string> {
  // 1. Install union of runtime deps (iam + o-auth combined).
  //    drizzle-orm: the package trees ship Drizzle persistence (pgTable schemas +
  //    DrizzleCatalystRepository subclasses + drizzle-orm `sql` raw-SQL usage) —
  //    pinned to the same version the reference consumer backend uses.
  await ctx.install([
    'nestjs-i18n',
    '@nestjs/jwt',
    '@nestjs/passport',
    'passport',
    'passport-jwt',
    'drizzle-orm@1.0.0-rc.4',
  ]);

  // 2. Wire @bridges/bridges.module.ts to the golden-reference shape
  //    (idempotent: skip-if-present for each import / array element).
  const bridgesModule = ctx.sourceFile('@bridges', 'bridges.module.ts');
  wireBridgesModule(bridgesModule);

  // 3. Add the seven identity bridges to the @bridges/providers/index.ts barrel (additive:
  //    a barrel `tools` already extended keeps its lines).
  ensureBridgesProvidersExports(ctx.cwd, [
    'account-loader.bridge',
    'credential-verifier.bridge',
    'iam-client-reader.bridge',
    'account-cache-invalidator.bridge',
    'iam-account-session-revoker.bridge',
    'access-token-state-reader.bridge',
    'o-auth-second-factor.bridge',
  ]);

  // 4. Undo the no-IAM defaults the application packager wrote: the disabled guards of `@Auth`
  //    and the local ACCOUNT_LOADER / ACCESS_TOKEN_STATE_READER bindings of AuthenticationModule.
  restoreAuthGuards(ctx.sourceFile('@aurora', 'decorators', 'auth.decorator.ts'));
  removeLocalAuthenticationDefaults(
    ctx.sourceFile('@aurora', 'modules', 'authentication', 'authentication.module.ts'),
  );

  // 5. Tools wiring: bridges, tokens, barrel lines and Drizzle aggregators (idempotent).
  await wireToolsBackend(ctx);

  // 6. iam and o-auth in both Drizzle aggregators, plus their three cross-BC relations.
  await wireIdentityDrizzle(ctx);

  // 7. Format the touched files with the consumer's Prettier so that
  //    eslint-plugin-prettier/recommended + prettier-plugin-organize-imports
  //    pass without further changes (fixes #1 from the adversarial review).
  await formatWorkspaceFiles(ctx, [
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
    'src/@aurora/decorators/auth.decorator.ts',
    'src/@aurora/modules/authentication/authentication.module.ts',
  ]);

  // 8. Set OAUTH_STRATEGY=local-provider in .env (idempotent line rewrite).
  setEnvValue(ctx.cwd, 'OAUTH_STRATEGY', 'local-provider');

  // 9. GraphQL typings regen runs LAST (D6): the @api/iam, @api/o-auth and @api/tools
  //    schemas must be on disk before the generator resolves cross-BC adapter
  //    imports from @api/graphql.
  await runGraphqlTypes(ctx);

  // Return the post-install banner so the caller can print it after
  // spinner.succeed() — avoids mixing banner lines with the spinner chrome.
  const lines = [
    'Identity (IAM + OAuth + Tools) installed — next steps required:',
    '',
    '1. Generate the RSA keypair (run from the project root):',
    '     catalyst keys',
    '',
    '2. Set key paths in backend/.env:',
    '     OAUTH_PRIVATE_KEY_PATH = <path>/oauth-private.key',
    '     OAUTH_PUBLIC_KEY_PATH  = <path>/oauth-public.key',
    '',
    '3. Generate the first migration (run from the backend workspace):',
    '     pnpm db:generate --name init',
    '',
    '4. Enable the mailer in backend/.env (password recovery sends email and the',
    '   backend does not boot without it):',
    '     MAILER_ENABLED=true',
    '     MAILER_HOST, MAILER_PORT, MAILER_USER, MAILER_PASSWORD, MAILER_SECURE, MAILER_FROM',
    '',
    '5. Restart the backend (or run pnpm dev).',
  ];
  const width = Math.max(...lines.map((line) => line.length));
  const row = (line: string) => `║  ${line.padEnd(width)}  ║`;

  return `
╔${'═'.repeat(width + 4)}╗
${lines.map((line) => row(line)).join('\n')}
╚${'═'.repeat(width + 4)}╝
`;
}
