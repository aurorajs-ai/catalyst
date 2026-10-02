import type { PackageInstallerContext } from '../package-installer.js';

import {
  ensureBridgesProvidersExports,
  formatWorkspaceFiles,
  removeLocalAuthenticationDefaults,
  restoreAuthGuards,
  runGraphqlTypes,
  setEnvValue,
  wireBridgesModule,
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
 * 3. Extending the `@bridges/providers/index.ts` barrel with the identity bridges.
 * 4. Wiring `tools` through `wireToolsBackend`, the function the `tools` installer also runs
 *    (`o-auth` reads the `tools` key-value store at runtime).
 * 5. Formatting the touched files with the consumer's own Prettier (so
 *    eslint-plugin-prettier/recommended passes without further changes).
 * 6. Setting `OAUTH_STRATEGY=local-provider` in `.env`.
 * 7. Running GraphQL typings regeneration last (D6).
 *
 * MUST NOT:
 * - Edit `@aurora/decorators/auth.decorator.ts`.
 * - Auto-run `catalyst keys` or any seeder.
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

  // 3. Add the three identity bridges to the @bridges/providers/index.ts barrel (additive:
  //    a barrel `tools` already extended keeps its lines).
  ensureBridgesProvidersExports(ctx.cwd, [
    'account-loader.bridge',
    'credential-verifier.bridge',
    'iam-client-reader.bridge',
  ]);

  // 3b. Undo the no-IAM defaults the application packager wrote: the disabled guards of `@Auth`
  //     and the local ACCOUNT_LOADER / ACCESS_TOKEN_STATE_READER bindings of AuthenticationModule.
  restoreAuthGuards(ctx.sourceFile('@aurora', 'decorators', 'auth.decorator.ts'));
  removeLocalAuthenticationDefaults(
    ctx.sourceFile('@aurora', 'modules', 'authentication', 'authentication.module.ts'),
  );

  // 4. Tools wiring: bridges, tokens, barrel lines and Drizzle aggregators (idempotent).
  await wireToolsBackend(ctx);

  // 5. Format the touched files with the consumer's Prettier so that
  //    eslint-plugin-prettier/recommended + prettier-plugin-organize-imports
  //    pass without further changes (fixes #1 from the adversarial review).
  await formatWorkspaceFiles(ctx, [
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // 6. Set OAUTH_STRATEGY=local-provider in .env (idempotent line rewrite).
  setEnvValue(ctx.cwd, 'OAUTH_STRATEGY', 'local-provider');

  // 7. GraphQL typings regen runs LAST (D6): the @api/iam, @api/o-auth and @api/tools
  //    schemas must be on disk before the generator resolves cross-BC adapter
  //    imports from @api/graphql.
  await runGraphqlTypes(ctx);

  // Return the post-install banner so the caller can print it after
  // spinner.succeed() — avoids mixing banner lines with the spinner chrome.
  return `
╔══════════════════════════════════════════════════════════════════════════╗
║  Identity (IAM + OAuth + Tools) installed — next steps required:         ║
║                                                                          ║
║  1. Generate RSA keypair (run from the backend workspace):               ║
║       catalyst keys                                                      ║
║                                                                          ║
║  2. Set key paths in .env:                                               ║
║       OAUTH_PRIVATE_KEY_PATH = <path>/oauth-private.key                  ║
║       OAUTH_PUBLIC_KEY_PATH  = <path>/oauth-public.key                   ║
║                                                                          ║
║  3. Restart the backend (or run pnpm dev).                               ║
╚══════════════════════════════════════════════════════════════════════════╝
`;
}
